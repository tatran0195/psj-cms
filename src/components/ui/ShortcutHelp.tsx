import * as Dialog from '@radix-ui/react-dialog';
import { motion } from 'framer-motion';
import { X, Keyboard } from 'lucide-react';
import { shortcutLabel, type ShortcutAction } from '../../utils/keyboardShortcuts';

interface ShortcutHelpProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface ShortcutEntry {
  action: ShortcutAction;
  label: string;
  category: string;
}

const shortcuts: ShortcutEntry[] = [
  { action: 'search', label: 'Search documentation', category: 'Navigation' },
  { action: 'nav-prev', label: 'Previous document', category: 'Navigation' },
  { action: 'nav-next', label: 'Next document', category: 'Navigation' },
  { action: 'assets', label: 'Open asset library', category: 'Navigation' },
  { action: 'new-doc', label: 'Create new document', category: 'Editing' },
  { action: 'edit', label: 'Edit this page', category: 'Editing' },
  { action: 'diff', label: 'Compare versions', category: 'Editing' },
  { action: 'history', label: 'View commit history', category: 'Editing' },
  { action: 'theme', label: 'Toggle dark/light mode', category: 'Interface' },
  { action: 'help', label: 'Show this help panel', category: 'Interface' },
];

export function ShortcutHelp({ open, onOpenChange }: ShortcutHelpProps) {
  const grouped = shortcuts.reduce(
    (acc, s) => {
      if (!acc[s.category]) acc[s.category] = [];
      acc[s.category].push(s);
      return acc;
    },
    {} as Record<string, ShortcutEntry[]>
  );

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay asChild>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />
        </Dialog.Overlay>
        <Dialog.Content asChild>
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            className="fixed left-1/2 top-1/2 z-50 flex max-h-[85vh] w-[92vw] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border shadow-2xl"
            style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
          >
            <div className="flex items-center justify-between border-b px-5 py-4" style={{ borderColor: 'var(--color-border)' }}>
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg" style={{ background: 'var(--color-accent-blue-bg)' }}>
                  <Keyboard className="h-5 w-5" style={{ color: 'var(--color-accent-blue)' }} strokeWidth={1.75} />
                </div>
                <Dialog.Title className="text-[15px] font-bold" style={{ color: 'var(--color-text-primary)' }}>Keyboard Shortcuts</Dialog.Title>
              </div>
              <Dialog.Close asChild>
                <button className="rounded-md p-1.5 transition-colors hover:bg-[var(--color-surface-elevated)]" style={{ color: 'var(--color-text-secondary)' }} aria-label="Close">
                  <X className="h-5 w-5" />
                </button>
              </Dialog.Close>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {Object.entries(grouped).map(([category, entries]) => (
                <div key={category}>
                  <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-tertiary)' }}>
                    {category}
                  </h3>
                  <div className="space-y-1.5">
                    {entries.map((entry) => (
                      <div
                        key={entry.action}
                        className="flex items-center justify-between rounded-md px-3 py-2 transition-colors hover:bg-[var(--color-surface-elevated)]"
                      >
                        <span className="text-[13px]" style={{ color: 'var(--color-text-secondary)' }}>{entry.label}</span>
                        <kbd
                          className="inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-[11px] font-medium shadow-sm"
                          style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg)', color: 'var(--color-text-primary)' }}
                        >
                          {shortcutLabel(entry.action)}
                        </kbd>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t px-5 py-3" style={{ borderColor: 'var(--color-border)' }}>
              <p className="text-[11px]" style={{ color: 'var(--color-text-tertiary)' }}>
                Shortcuts are disabled while typing in input fields and text editors.
              </p>
            </div>
          </motion.div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
