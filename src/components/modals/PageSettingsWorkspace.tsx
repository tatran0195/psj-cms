import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import * as Tooltip from '@radix-ui/react-tooltip';
import {
  Settings2,
  FileText,
  Search,
  Trash2,
  Plus,
  X,
  HelpCircle,
  GitBranch,
  Check,
  Edit3,
  GitCompare,
  History,
  Download,
  Copy,
  Printer,
  Globe,
  Clock,
  Hash,
  Code2,
  ListTree,
} from 'lucide-react';
import { parseFrontmatter, stringifyFrontmatter, type Frontmatter } from '../../lib/frontmatter';
import { parseDoc } from '../../lib/content';
import { buildToc } from '../document/TableOfContents';
import type { DocContent } from '../../core/types';
import { useToast } from '../ui/Toast';
import { cn } from '../../utils/cn';

interface PageSettingsWorkspaceProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  doc: DocContent;
  onChangeMarkdown: (markdown: string) => void;
  currentBranch: string;
  onEdit?: () => void;
  onCompare?: () => void;
  onOpenHistory?: () => void;
  onDelete?: () => void;
}

const STANDARD_KEYS = new Set(['title', 'description', 'sidebar_label', 'sidebar_position', 'draft', 'tags']);

export function PageSettingsWorkspace({
  open,
  onOpenChange,
  doc,
  onChangeMarkdown,
  currentBranch,
  onEdit,
  onCompare,
  onOpenHistory,
  onDelete,
}: PageSettingsWorkspaceProps) {
  const { addToast } = useToast();
  const [activeTab, setActiveTab] = useState<'seo' | 'actions' | 'insights'>('seo');

  const markdown = doc.markdown;
  const path = doc.path;

  // Single parse of the real document — everything below derives from this
  const { data: frontmatter, body } = useMemo(() => parseFrontmatter(markdown), [markdown]);
  const parsed = useMemo(() => parseDoc(markdown, path), [markdown, path]);

  // ── Form state ────────────────────────────────────────────────────────────
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [sidebarLabel, setSidebarLabel] = useState('');
  const [sidebarPosition, setSidebarPosition] = useState<number | ''>('');
  const [draft, setDraft] = useState(false);
  const [tagsInput, setTagsInput] = useState('');
  const [customKeys, setCustomKeys] = useState<{ key: string; value: string }[]>([]);

  // Re-sync form whenever the drawer opens OR the underlying page changes.
  useEffect(() => {
    if (!open) return;
    setTitle((frontmatter.title as string) || '');
    setDescription((frontmatter.description as string) || '');
    setSidebarLabel((frontmatter.sidebar_label as string) || '');
    setSidebarPosition(typeof frontmatter.sidebar_position === 'number' ? frontmatter.sidebar_position : '');
    setDraft(frontmatter.draft === true);
    setTagsInput(Array.isArray(frontmatter.tags) ? frontmatter.tags.join(', ') : '');
    setCustomKeys(
      Object.entries(frontmatter)
        .filter(([k]) => !STANDARD_KEYS.has(k))
        .map(([k, v]) => ({ key: k, value: Array.isArray(v) ? v.join(', ') : String(v) }))
    );
    setActiveTab('seo');
  }, [open, path, frontmatter]);

  // ── Effective SEO values (form value → parsed fallback), for live preview ─
  const effectiveTitle = title.trim() || parsed.title;
  const effectiveDescription = description.trim() || parsed.description || '';

  // ── Build the frontmatter object the Save button will write ──────────────
  const pendingFrontmatter = useMemo(() => {
    const fm: Frontmatter = {};
    if (title.trim()) fm.title = title.trim();
    if (description.trim()) fm.description = description.trim();
    if (sidebarLabel.trim()) fm.sidebar_label = sidebarLabel.trim();
    if (typeof sidebarPosition === 'number') fm.sidebar_position = sidebarPosition;
    if (draft) fm.draft = true;
    const tags = tagsInput.split(',').map((t) => t.trim()).filter(Boolean);
    if (tags.length > 0) fm.tags = tags;
    for (const item of customKeys) {
      const k = item.key.trim();
      const v = item.value.trim();
      if (!k || !v) continue;
      if (v === 'true') fm[k] = true;
      else if (v === 'false') fm[k] = false;
      else if (!Number.isNaN(Number(v))) fm[k] = Number(v);
      else fm[k] = v;
    }
    return fm;
  }, [title, description, sidebarLabel, sidebarPosition, draft, tagsInput, customKeys]);

  // Dirty = serialized pending frontmatter differs from what the doc has now
  const isDirty = useMemo(
    () => stringifyFrontmatter(pendingFrontmatter) !== stringifyFrontmatter(frontmatter),
    [pendingFrontmatter, frontmatter]
  );

  const yamlPreview = useMemo(() => stringifyFrontmatter(pendingFrontmatter), [pendingFrontmatter]);

  const handleApplySettings = () => {
    const newMarkdown = stringifyFrontmatter(pendingFrontmatter) + '\n' + body.replace(/^\n+/, '');
    onChangeMarkdown(newMarkdown);
    addToast('Page settings committed to the working draft.', 'success');
  };

  // ── Real document insights ────────────────────────────────────────────────
  const insights = useMemo(() => {
    const headings = buildToc(parsed.body);
    const codeBlocks = (parsed.body.match(/```/g) || []).length / 2;
    const links = (parsed.body.match(/\[[^\]]*\]\([^)]+\)/g) || []).length;
    const images = (parsed.body.match(/!\[[^\]]*\]\([^)]+\)/g) || []).length;
    const lines = markdown.split('\n').length;
    return { headings, codeBlocks: Math.floor(codeBlocks), links, images, lines, chars: markdown.length };
  }, [parsed.body, markdown]);

  const latestCommit = doc.history[0];

  const runAction = (fn?: () => void) => {
    if (!fn) return;
    onOpenChange(false);
    // Let the drawer close animation start before the view switches
    setTimeout(fn, 120);
  };

  const handleExport = () => {
    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = path.split('/').pop() || 'document.md';
    a.click();
    URL.revokeObjectURL(url);
    addToast('Markdown source downloaded.', 'success');
  };

  const handleCopySource = async () => {
    await navigator.clipboard.writeText(markdown);
    addToast('Markdown source copied to clipboard.', 'success');
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            onClick={() => onOpenChange(false)}
          />

          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 260 }}
            className="fixed bottom-0 right-0 top-0 z-50 flex h-full w-[480px] max-w-[95vw] flex-col border-l shadow-2xl"
            style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
          >
            {/* Header — real page identity */}
            <div className="flex items-center justify-between border-b px-5 py-4" style={{ borderColor: 'var(--color-border)' }}>
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg" style={{ background: 'var(--color-accent-teal-bg)' }}>
                  <Settings2 className="h-5 w-5" style={{ color: 'var(--color-accent-teal)' }} />
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-[15px] font-bold" style={{ color: 'var(--color-text-primary)' }}>
                    {parsed.title}
                  </h2>
                  <p className="truncate font-mono text-[11px]" style={{ color: 'var(--color-text-tertiary)' }}>
                    {path} · {currentBranch}
                  </p>
                </div>
              </div>
              <button
                onClick={() => onOpenChange(false)}
                className="shrink-0 rounded-md p-1.5 transition-colors hover:bg-[var(--color-surface-elevated)]"
                style={{ color: 'var(--color-text-secondary)' }}
                aria-label="Close settings"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b px-2 text-[12px] font-medium" style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg)' }}>
              <TabButton active={activeTab === 'seo'} onClick={() => setActiveTab('seo')} label="SEO & Frontmatter" icon={<Search className="h-3.5 w-3.5" />} />
              <TabButton active={activeTab === 'actions'} onClick={() => setActiveTab('actions')} label="Actions" icon={<GitBranch className="h-3.5 w-3.5" />} />
              <TabButton active={activeTab === 'insights'} onClick={() => setActiveTab('insights')} label="Insights" icon={<FileText className="h-3.5 w-3.5" />} />
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-5">
              {/* ══ SEO & FRONTMATTER ══════════════════════════════════════ */}
              {activeTab === 'seo' && (
                <div className="space-y-4">
                  {/* Live SERP preview — reflects effective values incl. fallbacks */}
                  <div className="rounded-lg border p-3.5" style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg)' }}>
                    <div className="mb-2 flex items-center gap-1.5">
                      <Globe className="h-3.5 w-3.5" style={{ color: 'var(--color-text-tertiary)' }} />
                      <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--color-text-tertiary)' }}>
                        Search Preview
                      </span>
                    </div>
                    <p className="truncate text-[11px]" style={{ color: '#0e8a5f' }}>
                      psj-docs.dev › {path.replace(/\.mdx?$/i, '').split('/').join(' › ')}
                    </p>
                    <p className="mt-0.5 truncate text-[15px] font-medium" style={{ color: '#6d9eeb' }}>
                      {effectiveTitle} — PSJ Docs Platform
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug" style={{ color: 'var(--color-text-secondary)' }}>
                      {effectiveDescription.slice(0, 160) || 'No description available — add one below or write a first paragraph.'}
                    </p>
                  </div>

                  {/* Title with char counter */}
                  <div>
                    <FieldLabel label="Page Title" tooltip="Frontmatter title — overrides the H1. Used in document.title, Open Graph and Twitter cards." counter={title.length} limit={60} />
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder={parsed.title !== title ? `Fallback: ${parsed.title}` : 'Enter meta title...'}
                      className="w-full rounded-md border bg-transparent px-3 py-2 text-[13px] outline-none focus:border-[var(--color-accent-teal)]"
                      style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }}
                    />
                  </div>

                  {/* Description with char counter */}
                  <div>
                    <FieldLabel label="Description" tooltip="Syncs to meta[description], Open Graph, and Twitter cards. Falls back to the first paragraph." counter={description.length} limit={160} />
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder={parsed.description ? `Fallback: ${parsed.description.slice(0, 80)}…` : 'One-sentence description...'}
                      rows={3}
                      className="w-full rounded-md border bg-transparent px-3 py-2 text-[13px] outline-none focus:border-[var(--color-accent-teal)]"
                      style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <FieldLabel label="Sidebar Label" tooltip="Overrides the title in the navigation tree." />
                      <input
                        type="text"
                        value={sidebarLabel}
                        onChange={(e) => setSidebarLabel(e.target.value)}
                        placeholder="Intro"
                        className="w-full rounded-md border bg-transparent px-3 py-2 text-[13px] outline-none focus:border-[var(--color-accent-teal)]"
                        style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }}
                      />
                    </div>
                    <div>
                      <FieldLabel label="Sidebar Position" tooltip="Numeric ordering among siblings in the sidebar." />
                      <input
                        type="number"
                        value={sidebarPosition}
                        onChange={(e) => setSidebarPosition(e.target.value === '' ? '' : Number(e.target.value))}
                        placeholder="1"
                        className="w-full rounded-md border bg-transparent px-3 py-2 font-mono text-[13px] outline-none focus:border-[var(--color-accent-teal)]"
                        style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }}
                      />
                    </div>
                  </div>

                  {/* Tags as chips */}
                  <div>
                    <FieldLabel label="Tags" tooltip="Comma-separated keywords, stored as a YAML list." />
                    <input
                      type="text"
                      value={tagsInput}
                      onChange={(e) => setTagsInput(e.target.value)}
                      placeholder="getting-started, sdk, overview"
                      className="w-full rounded-md border bg-transparent px-3 py-2 text-[13px] outline-none focus:border-[var(--color-accent-teal)]"
                      style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }}
                    />
                    {tagsInput.trim() && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {tagsInput.split(',').map((t) => t.trim()).filter(Boolean).map((t) => (
                          <span key={t} className="rounded-full px-2 py-0.5 text-[10.5px] font-medium" style={{ background: 'var(--color-accent-teal-bg)', color: 'var(--color-accent-teal)' }}>
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Draft toggle */}
                  <div className="flex items-center justify-between rounded-lg border p-3" style={{ borderColor: 'var(--color-border)' }}>
                    <div>
                      <span className="text-[13px] font-semibold" style={{ color: 'var(--color-text-primary)' }}>Set as Draft</span>
                      <p className="text-[11px]" style={{ color: 'var(--color-text-tertiary)' }}>Hides the page from search and the sidebar.</p>
                    </div>
                    <button
                      onClick={() => setDraft((d) => !d)}
                      role="switch"
                      aria-checked={draft}
                      className="relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors duration-200"
                      style={{ background: draft ? 'var(--color-accent-teal)' : 'var(--color-border-strong)' }}
                    >
                      <span className="inline-block h-4 w-4 rounded-full bg-white transition-transform duration-200" style={{ transform: draft ? 'translate(18px, 2px)' : 'translate(2px, 2px)' }} />
                    </button>
                  </div>

                  {/* Custom keys */}
                  <div className="border-t pt-4" style={{ borderColor: 'var(--color-border)' }}>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--color-text-tertiary)' }}>Custom Frontmatter Keys</span>
                      <button onClick={() => setCustomKeys((p) => [...p, { key: '', value: '' }])} className="inline-flex items-center gap-1 text-[11px] font-semibold" style={{ color: 'var(--color-accent-teal)' }}>
                        <Plus className="h-3 w-3" /> Add key
                      </button>
                    </div>
                    <div className="space-y-2">
                      {customKeys.map((item, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input type="text" value={item.key} onChange={(e) => setCustomKeys((p) => p.map((it, i) => (i === idx ? { ...it, key: e.target.value } : it)))} placeholder="key" className="w-1/3 rounded-md border bg-transparent px-2.5 py-1.5 font-mono text-[11.5px] outline-none" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }} />
                          <input type="text" value={item.value} onChange={(e) => setCustomKeys((p) => p.map((it, i) => (i === idx ? { ...it, value: e.target.value } : it)))} placeholder="value" className="flex-1 rounded-md border bg-transparent px-2.5 py-1.5 font-mono text-[11.5px] outline-none" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-secondary)' }} />
                          <button onClick={() => setCustomKeys((p) => p.filter((_, i) => i !== idx))} className="rounded p-1 text-red-500 transition-colors hover:bg-red-500/10" aria-label="Remove key">
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Live YAML preview of exactly what Save writes */}
                  <div className="border-t pt-4" style={{ borderColor: 'var(--color-border)' }}>
                    <span className="mb-2 block text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--color-text-tertiary)' }}>
                      Will be written {isDirty && <span style={{ color: '#f59e0b' }}>· modified</span>}
                    </span>
                    <pre className="overflow-x-auto rounded-md border p-3 font-mono text-[11px] leading-relaxed" style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg)', color: 'var(--color-text-secondary)' }}>
                      {yamlPreview}
                    </pre>
                  </div>
                </div>
              )}

              {/* ══ ACTIONS ════════════════════════════════════════════════ */}
              {activeTab === 'actions' && (
                <div className="space-y-4">
                  {/* Real commit context */}
                  <div className="space-y-2 rounded-lg border p-4" style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg)' }}>
                    <div className="flex items-center gap-2">
                      <GitBranch className="h-4 w-4" style={{ color: 'var(--color-accent-teal)' }} />
                      <span className="text-[13px] font-bold" style={{ color: 'var(--color-text-primary)' }}>Branch · {currentBranch}</span>
                    </div>
                    {latestCommit ? (
                      <div className="text-[12px] leading-relaxed" style={{ color: 'var(--color-text-secondary)' }}>
                        HEAD <code className="font-mono text-[11px]" style={{ color: 'var(--color-accent-teal)' }}>{latestCommit.id.slice(0, 7)}</code> · {latestCommit.message}
                        <p className="mt-0.5 text-[11px]" style={{ color: 'var(--color-text-tertiary)' }}>
                          {latestCommit.author} · {new Date(latestCommit.date).toLocaleString()} · {latestCommit.version}
                        </p>
                      </div>
                    ) : (
                      <p className="text-[12px]" style={{ color: 'var(--color-text-tertiary)' }}>No commits yet for this document.</p>
                    )}
                  </div>

                  {/* Live quick actions */}
                  <div className="grid grid-cols-2 gap-2">
                    <ActionCard icon={<Edit3 className="h-4 w-4" />} label="Open in Editor" onClick={() => runAction(onEdit)} disabled={!onEdit} />
                    <ActionCard icon={<GitCompare className="h-4 w-4" />} label="Compare Versions" onClick={() => runAction(onCompare)} disabled={!onCompare} />
                    <ActionCard icon={<History className="h-4 w-4" />} label={`History (${doc.history.length})`} onClick={() => runAction(onOpenHistory)} disabled={!onOpenHistory} />
                    <ActionCard icon={<Download className="h-4 w-4" />} label="Export .md" onClick={handleExport} />
                    <ActionCard icon={<Copy className="h-4 w-4" />} label="Copy Source" onClick={handleCopySource} />
                    <ActionCard
                      icon={<Printer className="h-4 w-4" />}
                      label="Print Page"
                      onClick={() => { onOpenChange(false); setTimeout(() => window.print(), 250); }}
                    />
                  </div>

                  {/* Danger zone */}
                  {onDelete && (
                    <div className="space-y-2 rounded-lg border border-red-500/15 bg-red-500/[0.02] p-4">
                      <div className="flex items-center gap-2">
                        <Trash2 className="h-4 w-4 text-red-500" />
                        <span className="text-[13px] font-bold text-red-400">Archive this page</span>
                      </div>
                      <p className="text-[11.5px]" style={{ color: 'var(--color-text-tertiary)' }}>
                        Removes <code className="font-mono">{path.split('/').pop()}</code> from the live tree. Delta history stays recoverable until the next release GC.
                      </p>
                      <button
                        onClick={() => runAction(onDelete)}
                        className="w-full rounded-md border border-red-500/20 bg-red-500/10 py-1.5 text-[12px] font-semibold text-red-400 transition-all hover:bg-red-500/15"
                      >
                        Archive Page
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* ══ INSIGHTS — all real, derived from the live document ════ */}
              {activeTab === 'insights' && (
                <div className="space-y-4">
                  {/* Content stats */}
                  <div className="grid grid-cols-2 gap-2">
                    <StatCard icon={<Hash className="h-3.5 w-3.5" />} label="Words" value={parsed.stats.words.toLocaleString()} />
                    <StatCard icon={<Clock className="h-3.5 w-3.5" />} label="Reading time" value={parsed.stats.readingTime} />
                    <StatCard icon={<ListTree className="h-3.5 w-3.5" />} label="Headings" value={String(insights.headings.length)} />
                    <StatCard icon={<Code2 className="h-3.5 w-3.5" />} label="Code blocks" value={String(insights.codeBlocks)} />
                    <StatCard icon={<FileText className="h-3.5 w-3.5" />} label="Lines" value={insights.lines.toLocaleString()} />
                    <StatCard icon={<Globe className="h-3.5 w-3.5" />} label="Links / Images" value={`${insights.links} / ${insights.images}`} />
                  </div>

                  {/* Document record — real values from DocContent */}
                  <div className="space-y-2.5 rounded-lg border p-4" style={{ borderColor: 'var(--color-border)' }}>
                    <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--color-text-tertiary)' }}>Document Record</span>
                    <div className="space-y-1.5 font-mono text-[11px]" style={{ color: 'var(--color-text-tertiary)' }}>
                      <Row k="path" v={path} />
                      <Row k="author" v={doc.author} />
                      <Row k="updated_at" v={new Date(doc.updated_at).toLocaleString()} />
                      <Row k="branch" v={currentBranch} accent />
                      <Row k="head" v={latestCommit ? `${latestCommit.id.slice(0, 7)} (${latestCommit.version})` : '—'} />
                      <Row k="versions" v={String(doc.versions.length)} />
                      <Row k="commits" v={String(doc.history.length)} />
                      <Row k="draft" v={parsed.isDraft ? 'true' : 'false'} />
                      <Row k="size" v={`${(insights.chars / 1024).toFixed(1)} KB`} last />
                    </div>
                  </div>

                  {/* Recent commits — real history */}
                  <div className="space-y-2 rounded-lg border p-4" style={{ borderColor: 'var(--color-border)' }}>
                    <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--color-text-tertiary)' }}>Recent Commits</span>
                    {doc.history.slice(0, 3).map((c, i) => (
                      <div key={c.id} className="flex items-start gap-2 text-[11.5px]">
                        <code className="mt-0.5 shrink-0 font-mono text-[10px]" style={{ color: i === 0 ? 'var(--color-accent-teal)' : 'var(--color-text-tertiary)' }}>
                          {c.id.slice(0, 7)}
                        </code>
                        <div className="min-w-0">
                          <p className="truncate" style={{ color: 'var(--color-text-secondary)' }}>{c.message}</p>
                          <p className="text-[10px]" style={{ color: 'var(--color-text-tertiary)' }}>{c.author} · {new Date(c.date).toLocaleDateString()}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Outline — real headings */}
                  {insights.headings.length > 0 && (
                    <div className="space-y-1.5 rounded-lg border p-4" style={{ borderColor: 'var(--color-border)' }}>
                      <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--color-text-tertiary)' }}>Outline</span>
                      {insights.headings.map((h) => (
                        <p key={h.id} className="truncate text-[11.5px]" style={{ paddingLeft: h.level === 3 ? 14 : 0, color: 'var(--color-text-secondary)' }}>
                          {h.level === 3 ? '· ' : ''}{h.text}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer — only for the SEO tab (the others act instantly) */}
            {activeTab === 'seo' && (
              <div className="flex items-center justify-between border-t px-5 py-4" style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg)' }}>
                <span className="text-[11px]" style={{ color: isDirty ? '#f59e0b' : 'var(--color-text-tertiary)' }}>
                  {isDirty ? 'Unsaved frontmatter changes' : 'No changes'}
                </span>
                <button
                  onClick={handleApplySettings}
                  disabled={!isDirty}
                  className="inline-flex items-center gap-1.5 rounded-md px-4 py-1.5 text-[12px] font-semibold text-white transition-all hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-40"
                  style={{ background: 'var(--color-accent-teal)' }}
                >
                  <Check className="h-3.5 w-3.5" /> Apply Settings
                </button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ─── Shared UI helpers ───────────────────────────────────────────────────────

function Row({ k, v, accent = false, last = false }: { k: string; v: string; accent?: boolean; last?: boolean }) {
  return (
    <div className={cn('flex justify-between gap-3', !last && 'border-b pb-1')} style={{ borderColor: 'var(--color-border)' }}>
      <span>{k}</span>
      <span className="truncate text-right" style={{ color: accent ? 'var(--color-accent-teal)' : 'var(--color-text-secondary)' }}>{v}</span>
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-lg border p-3" style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg)' }}>
      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--color-text-tertiary)' }}>
        {icon}{label}
      </div>
      <p className="mt-1 text-[15px] font-bold" style={{ color: 'var(--color-text-primary)' }}>{value}</p>
    </div>
  );
}

function ActionCard({ icon, label, onClick, disabled = false }: { icon: React.ReactNode; label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="flex items-center gap-2 rounded-lg border p-3 text-left text-[12px] font-medium transition-colors enabled:hover:border-[var(--color-accent-teal)]/50 enabled:hover:bg-[var(--color-surface-elevated)] disabled:opacity-40"
      style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-secondary)' }}
    >
      <span style={{ color: 'var(--color-accent-teal)' }}>{icon}</span>
      {label}
    </button>
  );
}

function FieldLabel({ label, tooltip, counter, limit }: { label: string; tooltip: string; counter?: number; limit?: number }) {
  const over = counter !== undefined && limit !== undefined && counter > limit;
  return (
    <div className="mb-1.5 flex items-center gap-1.5">
      <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--color-text-tertiary)' }}>{label}</span>
      <TooltipHelper text={tooltip} />
      {counter !== undefined && limit !== undefined && (
        <span className="ml-auto font-mono text-[10px] tabular-nums" style={{ color: over ? '#f87171' : 'var(--color-text-tertiary)' }}>
          {counter}/{limit}
        </span>
      )}
    </div>
  );
}

function TabButton({ active, onClick, label, icon }: { active: boolean; onClick: () => void; label: string; icon: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'relative flex flex-1 items-center justify-center gap-1.5 border-b-2 py-3 font-medium transition-colors',
        active ? 'text-[var(--color-accent-teal)]' : 'text-[var(--color-text-tertiary)] hover:text-[var(--color-text-secondary)]'
      )}
      style={{ borderColor: active ? 'var(--color-accent-teal)' : 'transparent' }}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

function TooltipHelper({ text }: { text: string }) {
  return (
    <Tooltip.Provider delayDuration={200}>
      <Tooltip.Root>
        <Tooltip.Trigger asChild>
          <button className="rounded-full p-0.5" style={{ color: 'var(--color-text-tertiary)' }} aria-label="Help">
            <HelpCircle className="h-3.5 w-3.5" />
          </button>
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content className="max-w-xs rounded-md px-2.5 py-1.5 text-xs leading-relaxed shadow-lg" style={{ background: 'var(--color-surface-elevated)', color: 'var(--color-text-primary)' }} sideOffset={4}>
            {text}
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}
