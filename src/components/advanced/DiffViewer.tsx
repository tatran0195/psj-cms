import { useMemo, useState } from 'react';
import * as Select from '@radix-ui/react-select';
import { diffLines } from 'diff';
import { ChevronDown, Check, ArrowLeft, Columns2, AlignLeft, Plus, Minus } from 'lucide-react';
import type { DiffEntry, DocContent } from '../../core/types';

interface DiffViewerProps {
  doc: DocContent;
  onBack: () => void;
  fixedOldVersion?: string;
}

type ViewMode = 'unified' | 'split';

// Compute a structured diff between two markdown strings
function computeDiff(oldText: string, newText: string): DiffEntry[] {
  const parts = diffLines(oldText, newText);
  const entries: DiffEntry[] = [];
  let oldLine = 1;
  let newLine = 1;
  for (const part of parts) {
    const lines = part.value.split('\n');
    // diffLines keeps a trailing empty string after the last newline; drop it
    if (lines[lines.length - 1] === '') lines.pop();
    for (const line of lines) {
      if (part.added) {
        entries.push({ old_line: null, new_line: newLine++, type: 'add', content: line });
      } else if (part.removed) {
        entries.push({ old_line: oldLine++, new_line: null, type: 'delete', content: line });
      } else {
        entries.push({ old_line: oldLine++, new_line: newLine++, type: 'unchanged', content: line });
      }
    }
  }
  return entries;
}

function DiffRowUnified({ entry }: { entry: DiffEntry }) {
  const isAdd = entry.type === 'add';
  const isDel = entry.type === 'delete';
  return (
    <div
      className="flex min-h-[22px] items-start font-mono text-[12.5px] leading-[1.6]"
      style={{
        background: isAdd ? 'var(--color-diff-add-bg)' : isDel ? 'var(--color-diff-delete-bg)' : 'transparent',
      }}
    >
      <span className="w-10 shrink-0 select-none border-r px-2 text-right text-[11px]" style={{ color: 'var(--color-text-tertiary)', borderColor: 'var(--color-border)' }}>
        {entry.old_line ?? ''}
      </span>
      <span className="w-10 shrink-0 select-none border-r px-2 text-right text-[11px]" style={{ color: 'var(--color-text-tertiary)', borderColor: 'var(--color-border)' }}>
        {entry.new_line ?? ''}
      </span>
      <span className="w-6 shrink-0 select-none text-center font-bold" style={{ color: isAdd ? 'var(--color-diff-add-text)' : isDel ? 'var(--color-diff-delete-text)' : 'var(--color-text-tertiary)' }}>
        {isAdd ? '+' : isDel ? '-' : ''}
      </span>
      <span className="whitespace-pre-wrap break-words px-2" style={{ color: isAdd ? 'var(--color-diff-add-text)' : isDel ? 'var(--color-diff-delete-text)' : 'var(--color-text-secondary)' }}>
        {entry.content || ' '}
      </span>
    </div>
  );
}

function SplitView({ entries }: { entries: DiffEntry[] }) {
  const left = entries.filter((e) => e.type !== 'add');
  const right = entries.filter((e) => e.type !== 'delete');
  return (
    <div className="grid grid-cols-2 overflow-x-auto border" style={{ borderColor: 'var(--color-border)' }}>
      <div className="border-r" style={{ borderColor: 'var(--color-border)' }}>
        <div className="sticky top-0 border-b px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider" style={{ background: 'var(--color-surface-elevated)', color: 'var(--color-text-tertiary)', borderColor: 'var(--color-border)' }}>
          Old
        </div>
        {left.map((e, i) => (
          <div key={`l${i}`} className="flex min-h-[22px] items-start font-mono text-[12.5px] leading-[1.6]" style={{ background: e.type === 'delete' ? 'var(--color-diff-delete-bg)' : 'transparent' }}>
            <span className="w-10 shrink-0 select-none border-r px-2 text-right text-[11px]" style={{ color: 'var(--color-text-tertiary)', borderColor: 'var(--color-border)' }}>{e.old_line ?? ''}</span>
            <span className="whitespace-pre-wrap break-words px-2" style={{ color: e.type === 'delete' ? 'var(--color-diff-delete-text)' : 'var(--color-text-secondary)' }}>
              {e.type === 'delete' && <Minus className="mr-1 inline h-3 w-3" />}{e.content || ' '}
            </span>
          </div>
        ))}
      </div>
      <div>
        <div className="sticky top-0 border-b px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider" style={{ background: 'var(--color-surface-elevated)', color: 'var(--color-text-tertiary)', borderColor: 'var(--color-border)' }}>
          New
        </div>
        {right.map((e, i) => (
          <div key={`r${i}`} className="flex min-h-[22px] items-start font-mono text-[12.5px] leading-[1.6]" style={{ background: e.type === 'add' ? 'var(--color-diff-add-bg)' : 'transparent' }}>
            <span className="w-10 shrink-0 select-none border-r px-2 text-right text-[11px]" style={{ color: 'var(--color-text-tertiary)', borderColor: 'var(--color-border)' }}>{e.new_line ?? ''}</span>
            <span className="whitespace-pre-wrap break-words px-2" style={{ color: e.type === 'add' ? 'var(--color-diff-add-text)' : 'var(--color-text-secondary)' }}>
              {e.type === 'add' && <Plus className="mr-1 inline h-3 w-2.5" />}{e.content || ' '}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DiffViewer({ doc, onBack, fixedOldVersion }: DiffViewerProps) {
  const versions = doc.versions;
  const oldDefault = fixedOldVersion || versions.find((v) => v.version !== versions[0]?.version)?.version || versions[0]?.version;
  const [oldVersion, setOldVersion] = useState(oldDefault || '');
  const [newVersion, setNewVersion] = useState(versions[0]?.version || '');
  const [mode, setMode] = useState<ViewMode>('unified');

  const oldDoc = versions.find((v) => v.version === oldVersion);
  const newDoc = versions.find((v) => v.version === newVersion);

  const entries = useMemo(() => {
    if (!oldDoc || !newDoc) return [] as DiffEntry[];
    return computeDiff(oldDoc.markdown, newDoc.markdown);
  }, [oldDoc, newDoc]);

  const stats = useMemo(() => {
    const added = entries.filter((e) => e.type === 'add').length;
    const removed = entries.filter((e) => e.type === 'delete').length;
    return { added, removed };
  }, [entries]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors hover:bg-[var(--color-surface-elevated)]"
          style={{ color: 'var(--color-text-secondary)' }}
        >
          <ArrowLeft className="h-4 w-4" />Back to article
        </button>

        <div className="flex items-center gap-1 rounded-md border p-0.5" style={{ borderColor: 'var(--color-border)' }}>
          <button
            onClick={() => setMode('unified')}
            className="inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-[11px] font-medium transition-colors"
            style={{ background: mode === 'unified' ? 'var(--color-surface-elevated)' : 'transparent', color: mode === 'unified' ? 'var(--color-accent-teal)' : 'var(--color-text-tertiary)' }}
          >
            <AlignLeft className="h-3.5 w-3.5" />Unified
          </button>
          <button
            onClick={() => setMode('split')}
            className="inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-[11px] font-medium transition-colors"
            style={{ background: mode === 'split' ? 'var(--color-surface-elevated)' : 'transparent', color: mode === 'split' ? 'var(--color-accent-teal)' : 'var(--color-text-tertiary)' }}
          >
            <Columns2 className="h-3.5 w-3.5" />Split
          </button>
        </div>
      </div>

      <h1 className="text-[22px] font-bold tracking-tight sm:text-[26px]" style={{ color: 'var(--color-text-primary)' }}>
        Compare Versions
      </h1>
      <p className="mt-1 font-mono text-[12px]" style={{ color: 'var(--color-text-tertiary)' }}>{doc.path}</p>

      {/* Version selectors */}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <VersionSelect label="Base" value={oldVersion} onChange={setOldVersion} options={versions.map((v) => v.version)} />
        <span className="text-[14px]" style={{ color: 'var(--color-text-tertiary)' }}>→</span>
        <VersionSelect label="Target" value={newVersion} onChange={setNewVersion} options={versions.map((v) => v.version)} />

        {/* Stats */}
        <div className="ml-auto flex items-center gap-3 text-[12px] font-medium">
          <span className="inline-flex items-center gap-1" style={{ color: 'var(--color-diff-add-text)' }}>
            <Plus className="h-3.5 w-3.5" />{stats.added} added
          </span>
          <span className="inline-flex items-center gap-1" style={{ color: 'var(--color-diff-delete-text)' }}>
            <Minus className="h-3.5 w-3.5" />{stats.removed} removed
          </span>
        </div>
      </div>

      {/* Diff body */}
      <div className="mt-4 overflow-hidden rounded-lg border" style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg)' }}>
        {mode === 'unified' ? (
          <div className="overflow-x-auto">
            {entries.length === 0 ? (
              <p className="px-4 py-8 text-center text-[13px]" style={{ color: 'var(--color-text-tertiary)' }}>No differences between selected versions.</p>
            ) : (
              entries.map((entry, i) => <DiffRowUnified key={i} entry={entry} />)
            )}
          </div>
        ) : (
          <SplitView entries={entries} />
        )}
      </div>
    </div>
  );
}

function VersionSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-tertiary)' }}>{label}</span>
      <Select.Root value={value} onValueChange={onChange}>
        <Select.Trigger
          className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-mono text-[12px] outline-none transition-colors hover:bg-[var(--color-surface-elevated)]"
          style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)', background: 'var(--color-surface)' }}
          aria-label={`Select ${label} version`}
        >
          <Select.Value />
          <ChevronDown className="h-3.5 w-3.5 opacity-60" />
        </Select.Trigger>
        <Select.Portal>
          <Select.Content position="popper" sideOffset={6} className="overflow-hidden rounded-lg border shadow-xl dialog-content" style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
            <Select.Viewport className="p-1">
              {options.map((opt) => (
                <Select.Item key={opt} value={opt} className="relative flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 font-mono text-[12px] outline-none select-none data-[highlighted]:bg-[var(--color-accent-teal-bg)]" style={{ color: 'var(--color-text-primary)' }}>
                  <Select.ItemIndicator><Check className="h-3.5 w-3.5" style={{ color: 'var(--color-accent-teal)' }} /></Select.ItemIndicator>
                  <Select.ItemText>{opt}</Select.ItemText>
                </Select.Item>
              ))}
            </Select.Viewport>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}
