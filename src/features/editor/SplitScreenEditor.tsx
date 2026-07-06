import { useRef, useState, useCallback, useEffect } from 'react';
import * as Select from '@radix-ui/react-select';
import { FormattingRibbon, type FormatAction } from './FormattingRibbon';
import { MarkdownRenderer } from '../../components/document/MarkdownRenderer';
import { ArrowLeft, Save, Undo2, GitCommitVertical, Check, FileWarning, Upload, Globe, ChevronDown } from 'lucide-react';
import type { DocContent } from '../../core/types';
import { documentTemplates } from '../../shared/data';
import { ConfirmModal } from '../../components/modals/ConfirmModal';
import { InsertVideoModal } from '../../components/modals/InsertVideoModal';
import { parseDoc } from '../../lib/content';

interface SplitScreenEditorProps {
  doc: DocContent;
  onBack: () => void;
  onSave: (markdown: string, message: string) => void;
  onInsertAsset: () => void;
  onUploadImage?: (file: File) => Promise<string | null>;
  currentLocale?: 'en' | 'ja';
  onLocaleChange?: (locale: 'en' | 'ja') => void;
}

const TABLE_TEMPLATE = `\n| Column | Type | Description |\n| --- | --- | --- |\n| \`id\` | string | Identifier |\n| \`name\` | string | Display name |\n`;
const ADMONITION_TEMPLATE = `\n> [!NOTE]\n> Write your note here.\n`;

export function SplitScreenEditor({ doc, onBack, onSave, onInsertAsset, onUploadImage, currentLocale = 'en', onLocaleChange }: SplitScreenEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const [content, setContent] = useState(doc.markdown);
  const [commitMessage, setCommitMessage] = useState('');
  const [saved, setSaved] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [confirmRevert, setConfirmRevert] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [cursor, setCursor] = useState({ line: 1, col: 1 });

  const isDirty = content !== doc.markdown;
  const previewParsed = parseDoc(content, doc.path);
  const stats = previewParsed.stats;

  const draftKey = `psj-draft-${currentLocale}:${doc.path}`;
  useEffect(() => {
    const saved = localStorage.getItem(draftKey);
    if (saved && saved !== doc.markdown) { setContent(saved); } else { setContent(doc.markdown); }
  }, [doc.path, doc.markdown, draftKey]);

  useEffect(() => {
    if (content === doc.markdown) { localStorage.removeItem(draftKey); return; }
    const t = setTimeout(() => { try { localStorage.setItem(draftKey, content); } catch {} }, 800);
    return () => clearTimeout(t);
  }, [content, doc.markdown, draftKey]);

  const updateCursor = useCallback(() => {
    const ta = textareaRef.current; if (!ta) return;
    const lines = ta.value.slice(0, ta.selectionStart).split('\n');
    setCursor({ line: lines.length, col: lines[lines.length - 1].length + 1 });
  }, []);

  const handleEditorScroll = useCallback(() => {
    const ta = textareaRef.current; const pv = previewRef.current;
    if (!ta || !pv) return;
    pv.scrollTop = (ta.scrollTop / Math.max(1, ta.scrollHeight - ta.clientHeight)) * Math.max(0, pv.scrollHeight - pv.clientHeight);
  }, []);

  const handleEditorDragOver = useCallback((e: React.DragEvent) => { if (Array.from(e.dataTransfer.types).includes('Files')) { e.preventDefault(); e.stopPropagation(); setIsDragOver(true); } }, []);
  const handleEditorDragLeave = useCallback((e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); if (e.currentTarget === e.target) setIsDragOver(false); }, []);
  const handleEditorDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation(); setIsDragOver(false);
    const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith('image/')); if (files.length === 0) return;
    const ta = textareaRef.current; if (!ta) return;
    for (const file of files) {
      let imgUrl = `/assets/${file.name}`; if (onUploadImage) { const u = await onUploadImage(file); if (u) imgUrl = u; }
      const alt = file.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' ');
      const md = `\n![${alt}](${imgUrl})\n`; const pos = ta.selectionStart;
      setContent((c) => c.slice(0, pos) + md + c.slice(ta.selectionEnd));
      requestAnimationFrame(() => { ta.focus(); ta.selectionStart = ta.selectionEnd = pos + md.length; });
    }
  }, [onUploadImage]);

  const applyFormat = useCallback((action: FormatAction) => {
    const ta = textareaRef.current; if (!ta) return;
    const start = ta.selectionStart; const end = ta.selectionEnd; const value = ta.value; const selected = value.slice(start, end);
    const wrap = (pre: string, suf: string, ph: string) => { const t = selected || ph; setContent(value.slice(0, start) + pre + t + suf + value.slice(end)); requestAnimationFrame(() => { ta.focus(); ta.selectionStart = start + pre.length; ta.selectionEnd = start + pre.length + t.length; }); };
    const linePrefix = (pre: string) => { const ls = value.lastIndexOf('\n', start - 1) + 1; setContent(value.slice(0, ls) + pre + value.slice(ls)); requestAnimationFrame(() => { ta.focus(); ta.selectionStart = ta.selectionEnd = start + pre.length; }); };
    const insert = (text: string) => { setContent(value.slice(0, start) + text + value.slice(end)); requestAnimationFrame(() => { ta.focus(); ta.selectionStart = ta.selectionEnd = start + text.length; }); };
    switch (action) {
      case 'bold': wrap('**', '**', 'bold text'); break; case 'italic': wrap('*', '*', 'italic text'); break; case 'strike': wrap('~~', '~~', 'strikethrough'); break;
      case 'h1': linePrefix('# '); break; case 'h2': linePrefix('## '); break; case 'h3': linePrefix('### '); break; case 'h4': linePrefix('#### '); break;
      case 'ul': linePrefix('- '); break; case 'ol': linePrefix('1. '); break;
      case 'code': wrap('\n```ts\n', '\n```\n', '// code here'); break; case 'link': wrap('[', '](https://)', 'link text'); break;
      case 'table': insert(TABLE_TEMPLATE); break; case 'admonition': insert(ADMONITION_TEMPLATE); break;
    }
  }, []);

  const handleInsertTemplate = useCallback((tc: string) => {
    const ta = textareaRef.current; if (!ta) { setContent((c) => c + '\n' + tc); setShowTemplates(false); return; }
    const start = ta.selectionStart; setContent(ta.value.slice(0, start) + tc + ta.value.slice(ta.selectionEnd)); setShowTemplates(false);
    requestAnimationFrame(() => { ta.focus(); ta.selectionStart = ta.selectionEnd = start + tc.length; });
  }, []);

  const handleSave = useCallback(() => { onSave(content, commitMessage || `Update ${doc.path.split('/').pop()}`); localStorage.removeItem(draftKey); setSaved(true); setCommitMessage(''); setTimeout(() => setSaved(false), 2000); }, [content, commitMessage, doc.path, onSave, draftKey]);
  const handleRevert = useCallback(() => { localStorage.removeItem(draftKey); setContent(doc.markdown); setCommitMessage(''); }, [doc.markdown, draftKey]);

  return (
    <div className="flex flex-1 flex-col" style={{ minHeight: 'calc(100vh - var(--topbar-height))' }}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5" style={{ borderColor: 'var(--color-border)' }}>
        <div className="flex items-center gap-2">
          <button onClick={onBack} className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] font-medium transition-colors hover:bg-[var(--color-surface-elevated)]" style={{ color: 'var(--color-text-secondary)' }}><ArrowLeft className="h-4 w-4" />Back</button>
          <span className="font-mono text-[12px]" style={{ color: 'var(--color-text-tertiary)' }}>{doc.path}</span>
          {isDirty && <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ background: 'rgba(245,158,11,0.15)', color: '#fbbf24' }}><FileWarning className="h-3 w-3" />Unsaved</span>}
        </div>
        <div className="flex items-center gap-2">
          {onLocaleChange && (
            <Select.Root value={currentLocale} onValueChange={(v) => onLocaleChange(v as 'en' | 'ja')}>
              <Select.Trigger className="inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium outline-none transition-colors hover:bg-[var(--color-surface-elevated)]" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-secondary)' }} aria-label="Switch editor locale">
                <Globe className="h-3.5 w-3.5" /><Select.Value /><ChevronDown className="h-3 w-3 opacity-60" />
              </Select.Trigger>
              <Select.Portal>
                <Select.Content position="popper" sideOffset={6} className="z-[60] overflow-hidden rounded-lg border shadow-xl" style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
                  <Select.Viewport className="p-1">
                    <Select.Item value="en" className="cursor-pointer rounded-md px-2 py-1.5 text-[12px] outline-none data-[highlighted]:bg-[var(--color-accent-teal-bg)]" style={{ color: 'var(--color-text-primary)' }}><Select.ItemText>🇺🇸 EN</Select.ItemText></Select.Item>
                    <Select.Item value="ja" className="cursor-pointer rounded-md px-2 py-1.5 text-[12px] outline-none data-[highlighted]:bg-[var(--color-accent-teal-bg)]" style={{ color: 'var(--color-text-primary)' }}><Select.ItemText>🇯🇵 JA</Select.ItemText></Select.Item>
                  </Select.Viewport>
                </Select.Content>
              </Select.Portal>
            </Select.Root>
          )}
          <span className="hidden font-mono text-[11px] sm:inline" style={{ color: 'var(--color-text-tertiary)' }}>Ln {cursor.line}, Col {cursor.col} · {stats.words} words · {stats.readingTime}</span>
        </div>
      </div>

      <FormattingRibbon onFormat={applyFormat} onInsertAsset={onInsertAsset} onInsertTemplate={() => setShowTemplates((s) => !s)} onInsertVideo={() => setVideoModalOpen(true)} />

      {showTemplates && (
        <div className="border-b p-2" style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg)' }}>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {documentTemplates.filter((t) => t.type === 'file').map((t) => (
              <button key={t.id} onClick={() => handleInsertTemplate(t.default_content)} className="rounded-md border p-2 text-left transition-colors hover:border-[var(--color-accent-teal)]/50" style={{ borderColor: 'var(--color-border)', background: 'var(--color-surface)' }}>
                <span className="text-[12px] font-semibold" style={{ color: 'var(--color-text-primary)' }}>{t.label}</span>
                <span className="mt-0.5 block text-[10px]" style={{ color: 'var(--color-text-tertiary)' }}>{t.description}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid flex-1 grid-cols-1 lg:grid-cols-2" style={{ minHeight: 0 }}>
        <div className="flex min-w-0 flex-col border-r" style={{ borderColor: 'var(--color-border)' }}>
          <div className="border-b px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-tertiary)', background: 'var(--color-surface)' }}>Markdown Source</div>
          <div className="relative min-h-[360px] flex-1 overflow-hidden lg:min-h-0" onDragOver={handleEditorDragOver} onDragLeave={handleEditorDragLeave} onDrop={handleEditorDrop}>
            {isDragOver && <div className="absolute inset-0 z-10 flex items-center justify-center border-2 border-dashed" style={{ background: 'rgba(20, 184, 166, 0.1)', borderColor: 'var(--color-accent-teal)' }}><div className="flex flex-col items-center gap-2"><Upload className="h-6 w-6" style={{ color: 'var(--color-accent-teal)' }} /><span className="text-[12px] font-semibold" style={{ color: 'var(--color-accent-teal)' }}>Drop image to insert</span></div></div>}
            <textarea ref={textareaRef} value={content} onChange={(e) => { setContent(e.target.value); updateCursor(); }} onKeyUp={updateCursor} onClick={updateCursor} onScroll={handleEditorScroll} spellCheck={false} className="absolute inset-0 block h-full w-full resize-none bg-transparent p-4 font-mono text-[13px] leading-relaxed outline-none" style={{ color: 'var(--color-text-primary)' }} aria-label="Markdown source editor" />
          </div>
        </div>
        <div ref={previewRef} className="flex min-w-0 flex-col overflow-y-auto" style={{ background: 'var(--color-bg)', minHeight: '360px' }}>
          <div className="sticky top-0 z-10 border-b px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-tertiary)', background: 'var(--color-surface)' }}>Live Preview</div>
          <div className="min-w-0 p-4 lg:p-6">
            {previewParsed.frontmatter && Object.keys(previewParsed.frontmatter).length > 0 && (
              <div className="mb-4 rounded-lg border px-3 py-2" style={{ borderColor: 'var(--color-border)', background: 'var(--color-surface)' }}>
                <p className="mb-1.5 text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--color-text-tertiary)' }}>Frontmatter</p>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(previewParsed.frontmatter).map(([k, v]) => (
                    <span key={k} className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10.5px]" style={{ background: 'var(--color-surface-elevated)', color: 'var(--color-text-secondary)' }}>
                      <span style={{ color: 'var(--color-accent-teal)' }}>{k}:</span>{Array.isArray(v) ? v.join(', ') : String(v)}
                    </span>
                  ))}
                </div>
              </div>
            )}
            <MarkdownRenderer content={previewParsed.bodyWithTitle} />
          </div>
        </div>
      </div>

      <div className="sticky bottom-0 flex flex-wrap items-center gap-2 border-t px-4 py-2.5" style={{ borderColor: 'var(--color-border)', background: 'var(--color-surface)' }}>
        <GitCommitVertical className="h-4 w-4 shrink-0" style={{ color: 'var(--color-text-tertiary)' }} />
        <input type="text" value={commitMessage} onChange={(e) => setCommitMessage(e.target.value)} placeholder="Commit message (e.g. Update Docker installation steps)" className="min-w-0 flex-1 rounded-md border bg-transparent px-3 py-1.5 text-[12px] outline-none focus:border-[var(--color-accent-teal)]" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }} aria-label="Commit message" />
        <button onClick={() => setConfirmRevert(true)} disabled={!isDirty} className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-[12px] font-medium transition-colors enabled:hover:bg-[var(--color-surface-elevated)] disabled:opacity-40" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-secondary)' }}><Undo2 className="h-3.5 w-3.5" />Revert</button>
        <button onClick={handleSave} className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-semibold text-white transition-colors hover:opacity-90" style={{ background: saved ? '#10b981' : 'var(--color-accent-teal)' }}>{saved ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}{saved ? 'Committed' : 'Save & Commit'}</button>
      </div>

      <ConfirmModal open={confirmRevert} onOpenChange={setConfirmRevert} title="Discard Unsaved Changes?" description={`Revert working draft of ${doc.path.split('/').pop()} to the last committed state.`} details="All edits made since the last commit will be permanently discarded." confirmLabel="Discard & Revert" variant="warning" iconName="warning" onConfirm={handleRevert} />
      <InsertVideoModal open={videoModalOpen} onOpenChange={setVideoModalOpen} onInsert={(markdown) => handleInsertTemplate(markdown)} />
    </div>
  );
}
