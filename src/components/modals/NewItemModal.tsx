import { useState, useMemo } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import * as Tooltip from '@radix-ui/react-tooltip';
import { motion } from 'framer-motion';
import { X, File, Folder, FilePlus2, FolderPlus, Check, Copy } from 'lucide-react';
import { TemplateSelectorGrid } from './TemplateSelectorGrid';
import { cn } from '../../utils/cn';
import { filenameSlug, folderSlug } from '../../utils/slugify';
import { useToast } from '../ui/Toast';
import { IconPicker, renderFolderIcon } from '../ui/IconPicker';

interface NewItemModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  parentPath: string;
  onCreate: (params: { name: string; type: 'file' | 'folder'; templateId: string; icon?: string }) => void;
}

export function NewItemModal({ open, onOpenChange, parentPath, onCreate }: NewItemModalProps) {
  const [type, setType] = useState<'file' | 'folder'>('file');
  const [name, setName] = useState('');
  const [templateId, setTemplateId] = useState('blank');
  const [folderIcon, setFolderIcon] = useState<string>('folder');
  const { addToast } = useToast();

  // Auto-generate slug from name
  const slug = useMemo(() => {
    if (!name.trim()) return '';
    return type === 'file' ? filenameSlug(name) : folderSlug(name);
  }, [name, type]);

  const handleCreate = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const finalName = type === 'file' ? filenameSlug(trimmed) : folderSlug(trimmed);
    onCreate({
      name: finalName,
      type,
      templateId,
      icon: type === 'folder' ? folderIcon : undefined,
    });
    setName('');
    setType('file');
    setTemplateId('blank');
    setFolderIcon('folder');
    onOpenChange(false);
  };

  const copySlug = () => {
    if (slug) {
      navigator.clipboard.writeText(slug);
      addToast(`Copied "${slug}" to clipboard`, 'success');
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay asChild>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />
        </Dialog.Overlay>
        <Dialog.Content asChild>
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ type: 'spring', damping: 30, stiffness: 280 }}
            className="fixed left-1/2 top-1/2 z-50 flex max-h-[90vh] w-[92vw] max-w-xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border shadow-2xl"
            style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b px-5 py-4" style={{ borderColor: 'var(--color-border)' }}>
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg" style={{ background: 'var(--color-accent-teal-bg)' }}>
                  {type === 'file' ? <FilePlus2 className="h-5 w-5" style={{ color: 'var(--color-accent-teal)' }} strokeWidth={1.75} /> : <FolderPlus className="h-5 w-5" style={{ color: 'var(--color-accent-teal)' }} strokeWidth={1.75} />}
                </div>
                <div>
                  <Dialog.Title className="text-[15px] font-bold" style={{ color: 'var(--color-text-primary)' }}>Create New Item</Dialog.Title>
                  <Dialog.Description className="font-mono text-[11px]" style={{ color: 'var(--color-text-tertiary)' }}>{parentPath}/</Dialog.Description>
                </div>
              </div>
              <Dialog.Close asChild>
                <button className="rounded-md p-2 transition-colors hover:bg-[var(--color-surface-elevated)]" style={{ color: 'var(--color-text-secondary)' }} aria-label="Close"><X className="h-5 w-5" /></button>
              </Dialog.Close>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {/* File / Folder toggle */}
              <div className="grid grid-cols-2 gap-2">
                <TypeButton active={type === 'file'} onClick={() => setType('file')} icon={<File className="h-4 w-4" />} label="File" desc=".md document" />
                <TypeButton active={type === 'folder'} onClick={() => setType('folder')} icon={<Folder className="h-4 w-4" />} label="Folder" desc="directory" />
              </div>

              {/* Name input */}
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-tertiary)' }}>
                  {type === 'file' ? 'Display Name' : 'Folder Name'}
                </label>
                <input
                  type="text"
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                  placeholder={type === 'file' ? 'Docker Setup Guide' : 'Deployment Guides'}
                  className="w-full rounded-md border bg-transparent px-3 py-2 text-[13px] outline-none focus:border-[var(--color-accent-teal)]"
                  style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }}
                />
                {/* Slug preview */}
                {slug && (
                  <div className="mt-2 flex items-center gap-2 rounded-md border px-3 py-2" style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg)' }}>
                    <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-tertiary)' }}>slug</span>
                    <span className="flex-1 truncate font-mono text-[12px]" style={{ color: 'var(--color-accent-teal)' }}>
                      {parentPath ? `${parentPath}/` : ''}{slug}
                    </span>
                    <Tooltip.Root>
                      <Tooltip.Trigger asChild>
                        <button onClick={copySlug} className="rounded p-1 transition-colors hover:bg-[var(--color-surface-elevated)]" style={{ color: 'var(--color-text-tertiary)' }}>
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      </Tooltip.Trigger>
                      <Tooltip.Portal>
                        <Tooltip.Content className="rounded px-1.5 py-0.5 text-[10px] shadow-lg" style={{ background: 'var(--color-surface-elevated)', color: 'var(--color-text-primary)' }} sideOffset={4}>Copy slug</Tooltip.Content>
                      </Tooltip.Portal>
                    </Tooltip.Root>
                  </div>
                )}
              </div>

              {/* Template grid */}
              <div>
                <label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-tertiary)' }}>
                  {type === 'file' ? 'Template' : 'Folder Scaffolding'}
                </label>
                <TemplateSelectorGrid mode={type} selected={templateId} onSelect={setTemplateId} />
              </div>

              {/* Folder icon picker */}
              {type === 'folder' && (
                <div>
                  <label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-tertiary)' }}>
                    Folder Icon
                  </label>
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-11 w-11 items-center justify-center rounded-lg border"
                      style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg)', color: 'var(--color-accent-teal)' }}
                    >
                      {renderFolderIcon(folderIcon, { className: 'h-5 w-5', strokeWidth: 1.75 })}
                    </div>
                    <IconPicker value={folderIcon} onChange={setFolderIcon} align="start" />
                    <span className="text-[11px]" style={{ color: 'var(--color-text-tertiary)' }}>
                      Pick any Lucide icon
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-2 border-t px-5 py-3" style={{ borderColor: 'var(--color-border)' }}>
              <Dialog.Close asChild>
                <button className="rounded-md border px-3 py-1.5 text-[12px] font-medium transition-colors hover:bg-[var(--color-surface-elevated)]" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-secondary)' }}>Cancel</button>
              </Dialog.Close>
              <button
                onClick={handleCreate}
                disabled={!name.trim()}
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-semibold text-white transition-colors hover:opacity-90 disabled:opacity-40"
                style={{ background: 'var(--color-accent-teal)' }}
              >
                <Check className="h-3.5 w-3.5" />Create
              </button>
            </div>
          </motion.div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function TypeButton({ active, onClick, icon, label, desc }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string; desc: string }) {
  return (
    <Tooltip.Provider delayDuration={200}>
      <button
        onClick={onClick}
        className={cn('flex items-center gap-2 rounded-md border px-3 py-2 text-left transition-all')}
        style={{
          borderColor: active ? 'var(--color-accent-teal)' : 'var(--color-border)',
          background: active ? 'var(--color-accent-teal-bg)' : 'transparent',
          color: active ? 'var(--color-accent-teal)' : 'var(--color-text-secondary)',
        }}
      >
        {icon}
        <span className="flex flex-col">
          <span className="text-[13px] font-semibold">{label}</span>
          <span className="text-[10px]" style={{ color: 'var(--color-text-tertiary)' }}>{desc}</span>
        </span>
      </button>
    </Tooltip.Provider>
  );
}
