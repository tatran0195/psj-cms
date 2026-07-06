// Fumadocs-style <Files> / <Folder> / <File> — renders a file-tree diagram
// inside MDX documents. Folders are collapsible like fumadocs-ui.
//
//   <Files>
//     <Folder name="app" defaultOpen>
//       <File name="layout.tsx" />
//       <File name="page.tsx" />
//     </Folder>
//     <File name="package.json" />
//   </Files>

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { File as FileIcon, Folder as FolderIcon, FolderOpen, ChevronRight } from 'lucide-react';
import { cn } from '../../utils/cn';

export function Files({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="my-5 rounded-lg border p-2 not-prose"
      style={{ borderColor: 'var(--color-border)', background: 'var(--color-surface)' }}
      role="tree"
    >
      {children}
    </div>
  );
}

export function File({ name, icon }: { name: string; icon?: React.ReactNode }) {
  return (
    <div
      className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px]"
      style={{ color: 'var(--color-text-secondary)' }}
      role="treeitem"
    >
      <span className="w-3.5 shrink-0" aria-hidden />
      <span className="shrink-0" style={{ color: 'var(--color-text-tertiary)' }}>
        {icon ?? <FileIcon className="h-[15px] w-[15px]" strokeWidth={1.75} />}
      </span>
      <span className="truncate font-mono text-[12.5px]">{name}</span>
    </div>
  );
}

export function Folder({
  name,
  defaultOpen = false,
  children,
}: {
  name: string;
  defaultOpen?: boolean;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div role="treeitem" aria-expanded={open}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] transition-colors hover:bg-[var(--color-surface-elevated)]"
        style={{ color: 'var(--color-text-secondary)' }}
      >
        <ChevronRight
          className={cn('h-3.5 w-3.5 shrink-0 transition-transform', open && 'rotate-90')}
          style={{ color: 'var(--color-text-tertiary)' }}
        />
        <span className="shrink-0" style={{ color: open ? 'var(--color-accent-teal)' : 'var(--color-text-tertiary)' }}>
          {open ? <FolderOpen className="h-[15px] w-[15px]" strokeWidth={1.75} /> : <FolderIcon className="h-[15px] w-[15px]" strokeWidth={1.75} />}
        </span>
        <span className="truncate font-mono text-[12.5px]">{name}</span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden pl-4"
            style={{ borderLeft: '1px solid var(--color-border)', marginLeft: '13px' }}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
