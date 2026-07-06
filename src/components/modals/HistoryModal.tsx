import * as Dialog from '@radix-ui/react-dialog';
import { motion } from 'framer-motion';
import { X, GitCommit, User, Calendar, MessageSquare, Hash } from 'lucide-react';
import type { Commit, DocContent } from '../../core/types';

interface HistoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  doc: DocContent | null;
  onCompareCommit?: (commit: Commit) => void;
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function HistoryModal({ open, onOpenChange, doc, onCompareCommit }: HistoryModalProps) {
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
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ type: 'spring', damping: 30, stiffness: 280 }}
            className="fixed left-1/2 top-1/2 z-50 flex max-h-[85vh] w-[92vw] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border shadow-2xl"
            style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b px-5 py-4" style={{ borderColor: 'var(--color-border)' }}>
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg" style={{ background: 'var(--color-accent-blue-bg)' }}>
                  <GitCommit className="h-5 w-5" style={{ color: 'var(--color-accent-blue)' }} strokeWidth={1.75} />
                </div>
                <div>
                  <Dialog.Title className="text-[15px] font-bold" style={{ color: 'var(--color-text-primary)' }}>
                    Commit History &amp; Blame
                  </Dialog.Title>
                  <Dialog.Description className="font-mono text-[11px]" style={{ color: 'var(--color-text-tertiary)' }}>
                    {doc?.path}
                  </Dialog.Description>
                </div>
              </div>
              <Dialog.Close asChild>
                <button className="rounded-md p-2 transition-colors hover:bg-[var(--color-surface-elevated)]" style={{ color: 'var(--color-text-secondary)' }} aria-label="Close">
                  <X className="h-5 w-5" />
                </button>
              </Dialog.Close>
            </div>

            {/* Commit timeline */}
            <div className="flex-1 overflow-y-auto p-5">
              <div className="relative">
                {/* Vertical line */}
                <div className="absolute bottom-2 left-[15px] top-2 w-px" style={{ background: 'var(--color-border)' }} />
                <ul className="space-y-4">
                  {doc?.history.map((commit, idx) => (
                    <li key={commit.id} className="relative flex gap-4">
                      <div
                        className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2"
                        style={{
                          background: idx === 0 ? 'var(--color-accent-teal)' : 'var(--color-surface)',
                          borderColor: idx === 0 ? 'var(--color-accent-teal)' : 'var(--color-border-strong)',
                        }}
                      >
                        <GitCommit className="h-4 w-4" style={{ color: idx === 0 ? 'white' : 'var(--color-text-tertiary)' }} strokeWidth={2} />
                      </div>
                      <div
                        className="flex-1 rounded-lg border p-3 transition-colors hover:border-[var(--color-accent-teal)]/40"
                        style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg)' }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-[13px] font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                            {commit.message}
                          </span>
                          {idx === 0 && (
                            <span className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase" style={{ background: 'var(--color-accent-teal)', color: 'white' }}>
                              HEAD
                            </span>
                          )}
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]" style={{ color: 'var(--color-text-tertiary)' }}>
                          <span className="flex items-center gap-1"><Hash className="h-3 w-3" /><span className="font-mono">{commit.id}</span></span>
                          <span className="flex items-center gap-1"><User className="h-3 w-3" />{commit.author}</span>
                          <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{formatDateTime(commit.date)}</span>
                          <span className="flex items-center gap-1 font-mono" style={{ color: 'var(--color-accent-teal)' }}>{commit.version}</span>
                        </div>
                        {onCompareCommit && idx < (doc.history.length - 1) && (
                          <button
                            onClick={() => onCompareCommit(commit)}
                            className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium"
                            style={{ color: 'var(--color-accent-blue)' }}
                          >
                            <MessageSquare className="h-3 w-3" />
                            Compare this commit with HEAD
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Footer */}
            <div className="border-t px-5 py-3" style={{ borderColor: 'var(--color-border)' }}>
              <p className="text-[11px]" style={{ color: 'var(--color-text-tertiary)' }}>
                {doc?.history.length || 0} commits · Stored as delta objects in the SQLite <code className="font-mono">objects</code> table.
              </p>
            </div>
          </motion.div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
