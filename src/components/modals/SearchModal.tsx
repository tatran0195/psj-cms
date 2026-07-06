import { useState, useEffect, useMemo, useCallback } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { motion } from 'framer-motion';
import {
  Search,
  FileText,
  BookOpen,
  Zap,
  Boxes,
  Rocket,
  X,
  Command,
} from 'lucide-react';
import type { TreeNode, SectionId, SearchResult } from '../../core/types';
import { sectionConfig, getDocument } from '../../shared/data';
import { parseDoc } from '../../lib/content';
import { cn } from '../../utils/cn';

// Strip markdown/JSX noise so snippets read as plain prose (FTS5-style)
function toPlainText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`|~-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Extract ~90 chars of context around the first match of q. */
function matchSnippet(text: string, q: string): string | null {
  const idx = text.toLowerCase().indexOf(q);
  if (idx === -1) return null;
  const start = Math.max(0, idx - 30);
  const end = Math.min(text.length, idx + q.length + 60);
  return (start > 0 ? '…' : '') + text.slice(start, end).trim() + (end < text.length ? '…' : '');
}

export interface CommandAction {
  id: string;
  label: string;
  icon: React.ReactNode;
  category: string;
  shortcut?: string;
  action: () => void;
}

interface SearchModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tree: TreeNode;
  onNavigate: (path: string) => void;
  commands?: CommandAction[];
  locale?: 'en' | 'ja';
}

function isMac() {
  if (typeof navigator === 'undefined') return false;
  return navigator.platform.toUpperCase().indexOf('MAC') >= 0;
}

function collectAllSearchableDocs(node: TreeNode, section: SectionId, trail: string[] = []): SearchResult[] {
  const results: SearchResult[] = [];
  const excludedDirs = new Set(['assets', 'images', 'scratch', '_partials', '.hidden', 'node_modules', '.git']);
  const assetExts = new Set(['.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.pdf', '.zip', '.mp4']);

  function walk(n: TreeNode, currentTrail: string[]) {
    if (n.isHidden) return;
    if (!n.isFile && excludedDirs.has(n.name.toLowerCase())) return;
    if (n.isFile) {
      const ext = n.name.slice(n.name.lastIndexOf('.')).toLowerCase();
      if (assetExts.has(ext)) return;
    }

    if (n.isFile) {
      const label = n.title || n.name.replace(/^\d+[-_]?/, '').replace(/\.md$/i, '').replace(/[-_]/g, ' ');
      results.push({
        path: n.path,
        title: label.replace(/\b\w/g, (c) => c.toUpperCase()),
        section_heading: currentTrail.join(' > '),
        snippet: `Documentation for ${label}. Located in ${sectionConfig[section].label}.`,
        version: 'v2.1.0',
      });
    } else {
      const label = n.title || n.name.replace(/^\d+[-_]?/, '').replace(/[-_]/g, ' ');
      const newTrail = [...currentTrail, label];
      for (const child of Object.values(n.children)) {
        walk(child, newTrail);
      }
    }
  }

  for (const child of Object.values(node.children)) {
    walk(child, trail);
  }

  return results;
}

const sectionIcons: Record<SectionId, React.ReactNode> = {
  guides: <BookOpen className="h-3.5 w-3.5" strokeWidth={1.75} />,
  api: <Zap className="h-3.5 w-3.5" strokeWidth={1.75} />,
  architecture: <Boxes className="h-3.5 w-3.5" strokeWidth={1.75} />,
  'release-notes': <Rocket className="h-3.5 w-3.5" strokeWidth={1.75} />,
};

export function SearchModal({ open, onOpenChange, tree, onNavigate, commands = [], locale = 'en' }: SearchModalProps) {
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [osModKey, setOsModKey] = useState('Ctrl');

  useEffect(() => {
    setOsModKey(isMac() ? '⌘' : 'Ctrl');
  }, []);

  // Build index of all documents across all sections
  const allDocs = useMemo(() => {
    const docs: SearchResult[] = [];
    for (const [sectionId, sectionNode] of Object.entries(tree.children)) {
      if (sectionNode) {
        docs.push(...collectAllSearchableDocs(sectionNode, sectionId as SectionId));
      }
    }
    return docs;
  }, [tree]);

  // Full-text index over real document bodies (built once; ~dozens of docs)
  const contentIndex = useMemo(() => {
    const index = new Map<string, string>();
    for (const d of allDocs) {
      try {
        const doc = getDocument(d.path, locale);
        const parsed = parseDoc(doc.markdown, d.path);
        index.set(d.path, toPlainText(parsed.body));
      } catch { /* skip unreadable */ }
    }
    return index;
  }, [allDocs, locale]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      // Return first 8 docs when no query
      return allDocs.slice(0, 8);
    }
    const scored: { r: SearchResult; score: number }[] = [];
    for (const r of allDocs) {
      const titleHit = r.title.toLowerCase().includes(q);
      const pathHit = r.path.toLowerCase().includes(q);
      const body = contentIndex.get(r.path) || '';
      const bodySnippet = matchSnippet(body, q);

      if (!titleHit && !pathHit && !bodySnippet) continue;

      // Rank: title match > path match > body match
      const score = (titleHit ? 100 : 0) + (pathHit ? 40 : 0) + (bodySnippet ? 10 : 0);
      scored.push({
        r: bodySnippet && !titleHit ? { ...r, snippet: bodySnippet } : r,
        score,
      });
    }
    return scored.sort((a, b) => b.score - a.score).slice(0, 20).map((s) => s.r);
  }, [query, allDocs, contentIndex]);

  const filteredCommands = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((c) => c.label.toLowerCase().includes(q) || c.category.toLowerCase().includes(q));
  }, [query, commands]);

  // Reset selection when results change
  useEffect(() => {
    setSelectedIdx(0);
  }, [query, open]);

  // The visual list is: [ ...filteredCommands, ...results ] — one shared index space
  const totalItems = filteredCommands.length + results.length;

  const handleSelect = useCallback(
    (idx: number) => {
      if (idx < filteredCommands.length) {
        // Quick Action selected
        filteredCommands[idx].action();
        onOpenChange(false);
        setQuery('');
        return;
      }
      const result = results[idx - filteredCommands.length];
      if (result) {
        onNavigate(result.path);
        onOpenChange(false);
        setQuery('');
      }
    },
    [filteredCommands, results, onNavigate, onOpenChange]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIdx((i) => Math.min(i + 1, Math.max(0, totalItems - 1)));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIdx((i) => Math.max(i - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleSelect(selectedIdx);
      }
    },
    [totalItems, selectedIdx, handleSelect]
  );

  // Group results by section
  const groupedResults = useMemo(() => {
    const groups: Record<string, SearchResult[]> = {};
    for (const r of results) {
      const section = r.path.split('/')[0] || 'other';
      if (!groups[section]) groups[section] = [];
      groups[section].push(r);
    }
    return groups;
  }, [results]);

  // Track global index for keyboard navigation across groups
  let globalIdx = -1;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay asChild>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
          />
        </Dialog.Overlay>
        <Dialog.Content asChild>
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.97 }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed left-1/2 top-[12%] z-50 w-[92vw] max-w-2xl -translate-x-1/2 overflow-hidden rounded-xl border shadow-2xl"
            style={{
              background: 'var(--color-surface)',
              borderColor: 'var(--color-border)',
            }}
            onKeyDown={handleKeyDown}
          >
            {/* Search input */}
            <div
              className="flex items-center gap-3 border-b px-4 py-3.5"
              style={{ borderColor: 'var(--color-border)' }}
            >
              <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--color-text-tertiary)' }} />
              <input
                type="text"
                autoFocus
                placeholder="Search documentation... (⌘K)"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="flex-1 bg-transparent text-[14px] outline-none placeholder:text-[var(--color-text-tertiary)]"
                style={{ color: 'var(--color-text-primary)' }}
              />
              <kbd
                className="hidden sm:inline-flex items-center rounded px-1.5 py-0.5 font-mono text-[10px]"
                style={{ background: 'var(--color-surface-elevated)', color: 'var(--color-text-muted)' }}
              >
                ESC
              </kbd>
              <Dialog.Close asChild>
                <button
                  className="rounded p-1 transition-colors hover:bg-[var(--color-surface-elevated)] sm:hidden"
                  aria-label="Close search"
                >
                  <X className="h-4 w-4" style={{ color: 'var(--color-text-tertiary)' }} />
                </button>
              </Dialog.Close>
            </div>

            {/* Results */}
            <div className="max-h-[60vh] overflow-y-auto p-2">
              {results.length === 0 && filteredCommands.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <Search className="mb-2 h-8 w-8 opacity-30" strokeWidth={1.5} style={{ color: 'var(--color-text-tertiary)' }} />
                  <p className="text-[13px]" style={{ color: 'var(--color-text-secondary)' }}>
                    No results found for "{query}"
                  </p>
                </div>
              ) : (
                <>
                {/* Quick actions (commands) */}
                {filteredCommands.length > 0 && (
                  <div className="mb-1">
                    <div
                      className="flex items-center gap-1.5 px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider"
                      style={{ color: 'var(--color-text-tertiary)' }}
                    >
                      <Command className="h-3 w-3" /> Quick Actions
                    </div>
                    {filteredCommands.map((cmd) => {
                      globalIdx++;
                      const currentGlobalIdx = globalIdx;
                      const isSelected = currentGlobalIdx === selectedIdx;
                      return (
                        <button
                          key={cmd.id}
                          onMouseEnter={() => setSelectedIdx(currentGlobalIdx)}
                          onClick={() => { cmd.action(); onOpenChange(false); setQuery(''); }}
                          className={cn(
                            'flex w-full items-center gap-3 rounded-md px-2 py-2 text-left transition-colors'
                          )}
                          style={{
                            background: isSelected ? 'var(--color-accent-teal-bg)' : 'transparent',
                            color: isSelected ? 'var(--color-accent-teal)' : 'var(--color-text-secondary)',
                          }}
                        >
                          <span style={{ color: isSelected ? 'var(--color-accent-teal)' : 'var(--color-text-tertiary)' }}>
                            {cmd.icon}
                          </span>
                          <span className="flex-1 text-[13px] font-medium">{cmd.label}</span>
                          {cmd.shortcut && (
                            <kbd className="rounded px-1.5 py-0.5 font-mono text-[10px]" style={{ background: 'var(--color-surface-elevated)', color: 'var(--color-text-muted)' }}>
                              {cmd.shortcut}
                            </kbd>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
                {/* Document results */}
                {results.length > 0 && filteredCommands.length > 0 && (
                  <div className="my-1 h-px" style={{ background: 'var(--color-border)' }} />
                )}
                {Object.entries(groupedResults).map(([section, items]) => {
                  const sectionId = section as SectionId;
                  const cfg = sectionConfig[sectionId];
                  return (
                    <div key={section} className="mb-1">
                      <div
                        className="flex items-center gap-1.5 px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider"
                        style={{ color: 'var(--color-text-tertiary)' }}
                      >
                        {cfg ? (
                          <>
                            <span style={{ color: 'var(--color-accent-teal)' }}>{sectionIcons[sectionId]}</span>
                            {cfg.label}
                          </>
                        ) : (
                          section
                        )}
                      </div>
                      {items.map((r) => {
                        globalIdx++;
                        const currentGlobalIdx = globalIdx;
                        const isSelected = currentGlobalIdx === selectedIdx;
                        return (
                          <button
                            key={r.path}
                            onMouseEnter={() => setSelectedIdx(currentGlobalIdx)}
                            onClick={() => handleSelect(currentGlobalIdx)}
                            className={cn(
                              'flex w-full items-start gap-3 rounded-md px-2 py-2.5 text-left transition-colors'
                            )}
                            style={{
                              background: isSelected ? 'var(--color-accent-teal-bg)' : 'transparent',
                              color: isSelected ? 'var(--color-accent-teal)' : 'var(--color-text-secondary)',
                            }}
                          >
                            <FileText
                              className="mt-0.5 h-4 w-4 shrink-0"
                              strokeWidth={1.75}
                              style={{ color: isSelected ? 'var(--color-accent-teal)' : 'var(--color-text-tertiary)' }}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span
                                  className="truncate text-[13px] font-medium"
                                  style={{ color: isSelected ? 'var(--color-accent-teal)' : 'var(--color-text-primary)' }}
                                >
                                  {r.title}
                                </span>
                              </div>
                              {r.section_heading && (
                                <p className="mt-0.5 truncate text-[11px]" style={{ color: 'var(--color-text-tertiary)' }}>
                                  {r.section_heading}
                                </p>
                              )}
                              {/* Content match snippet with highlighted term */}
                              {query.trim() && r.snippet && r.snippet.toLowerCase().includes(query.trim().toLowerCase()) && (
                                <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug" style={{ color: 'var(--color-text-tertiary)' }}>
                                  {(() => {
                                    const q = query.trim();
                                    const idx = r.snippet.toLowerCase().indexOf(q.toLowerCase());
                                    if (idx === -1) return r.snippet;
                                    return (
                                      <>
                                        {r.snippet.slice(0, idx)}
                                        <mark className="rounded-sm px-0.5" style={{ background: 'var(--color-accent-teal-bg)', color: 'var(--color-accent-teal)' }}>
                                          {r.snippet.slice(idx, idx + q.length)}
                                        </mark>
                                        {r.snippet.slice(idx + q.length)}
                                      </>
                                    );
                                  })()}
                                </p>
                              )}
                            </div>
                            <span
                              className="shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px]"
                              style={{
                                background: isSelected ? 'rgba(20,184,166,0.2)' : 'var(--color-surface-elevated)',
                                color: isSelected ? 'var(--color-accent-teal)' : 'var(--color-text-tertiary)',
                              }}
                            >
                              {r.version}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
                </>
              )}
            </div>

            {/* Footer hint */}
            <div
              className="flex items-center gap-4 border-t px-4 py-2 text-[11px]"
              style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-tertiary)' }}
            >
              <span className="flex items-center gap-1">
                <kbd
                  className="inline-flex items-center rounded px-1 py-0.5 font-mono text-[10px]"
                  style={{ background: 'var(--color-surface-elevated)' }}
                >
                  ↑↓
                </kbd>
                navigate
              </span>
              <span className="flex items-center gap-1">
                <kbd
                  className="inline-flex items-center rounded px-1 py-0.5 font-mono text-[10px]"
                  style={{ background: 'var(--color-surface-elevated)' }}
                >
                  ↵
                </kbd>
                open
              </span>
              <span className="flex items-center gap-1">
                <kbd
                  className="inline-flex items-center rounded px-1 py-0.5 font-mono text-[10px]"
                  style={{ background: 'var(--color-surface-elevated)' }}
                >
                  ESC
                </kbd>
                close
              </span>
              <span className="ml-auto flex items-center gap-1">
                <Command className="h-3 w-3" />
                {osModKey}+K
              </span>
            </div>
          </motion.div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
