import { useState, useMemo } from 'react';
import * as Popover from '@radix-ui/react-popover';
import { motion } from 'framer-motion';
import {
  Folder,
  FolderOpen,
  FolderCog,
  FolderKanban,
  FolderTree,
  FolderGit2,
  FolderArchive,
  FolderLock,
  FolderClock,
  FolderCheck,
  Book,
  BookOpen,
  Boxes,
  Package,
  Rocket,
  Zap,
  Terminal,
  Code2,
  Cpu,
  Database,
  Server,
  Cloud,
  Globe,
  Layers,
  Layout,
  Puzzle,
  Wrench,
  Settings,
  Shield,
  Lock,
  Key,
  Sparkles,
  Compass,
  Map,
  Flag,
  Star,
  Heart,
  Bookmark,
  FileText,
  FileCode,
  Search,
  Filter,
  Bell,
  Users,
  User,
  Building2,
  Lightbulb,
  GraduationCap,
  Beaker,
  FlaskConical,
  Globe2,
  X,
  Check,
} from 'lucide-react';

// ─── Curated icon registry (Lucide subset best-suited for docs folders) ──────

export interface IconOption {
  id: string;
  label: string;
  Component: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

const ICON_OPTIONS: IconOption[] = [
  { id: 'folder', label: 'Folder', Component: Folder },
  { id: 'folder-open', label: 'Folder open', Component: FolderOpen },
  { id: 'folder-cog', label: 'Config', Component: FolderCog },
  { id: 'folder-kanban', label: 'Kanban', Component: FolderKanban },
  { id: 'folder-tree', label: 'Tree', Component: FolderTree },
  { id: 'folder-git', label: 'Git', Component: FolderGit2 },
  { id: 'folder-archive', label: 'Archive', Component: FolderArchive },
  { id: 'folder-lock', label: 'Private', Component: FolderLock },
  { id: 'folder-clock', label: 'Timeline', Component: FolderClock },
  { id: 'folder-check', label: 'Verified', Component: FolderCheck },
  { id: 'book', label: 'Book', Component: Book },
  { id: 'book-open', label: 'Guide', Component: BookOpen },
  { id: 'boxes', label: 'Bundles', Component: Boxes },
  { id: 'package', label: 'Package', Component: Package },
  { id: 'rocket', label: 'Release', Component: Rocket },
  { id: 'zap', label: 'API', Component: Zap },
  { id: 'terminal', label: 'CLI', Component: Terminal },
  { id: 'code', label: 'Code', Component: Code2 },
  { id: 'cpu', label: 'Compute', Component: Cpu },
  { id: 'database', label: 'Database', Component: Database },
  { id: 'server', label: 'Server', Component: Server },
  { id: 'cloud', label: 'Cloud', Component: Cloud },
  { id: 'globe', label: 'Web', Component: Globe },
  { id: 'layers', label: 'Layers', Component: Layers },
  { id: 'layout', label: 'Layout', Component: Layout },
  { id: 'puzzle', label: 'Plugin', Component: Puzzle },
  { id: 'wrench', label: 'Tools', Component: Wrench },
  { id: 'settings', label: 'Settings', Component: Settings },
  { id: 'shield', label: 'Security', Component: Shield },
  { id: 'lock', label: 'Access', Component: Lock },
  { id: 'key', label: 'Keys', Component: Key },
  { id: 'sparkles', label: 'Featured', Component: Sparkles },
  { id: 'compass', label: 'Overview', Component: Compass },
  { id: 'map', label: 'Roadmap', Component: Map },
  { id: 'flag', label: 'Milestones', Component: Flag },
  { id: 'star', label: 'Popular', Component: Star },
  { id: 'heart', label: 'Favorites', Component: Heart },
  { id: 'bookmark', label: 'Reference', Component: Bookmark },
  { id: 'file-text', label: 'Docs', Component: FileText },
  { id: 'file-code', label: 'Snippets', Component: FileCode },
  { id: 'search', label: 'Search', Component: Search },
  { id: 'filter', label: 'Filter', Component: Filter },
  { id: 'bell', label: 'Notify', Component: Bell },
  { id: 'users', label: 'Team', Component: Users },
  { id: 'user', label: 'Account', Component: User },
  { id: 'building', label: 'Enterprise', Component: Building2 },
  { id: 'lightbulb', label: 'Ideas', Component: Lightbulb },
  { id: 'graduation-cap', label: 'Learn', Component: GraduationCap },
  { id: 'beaker', label: 'Experiments', Component: Beaker },
  { id: 'flask', label: 'Lab', Component: FlaskConical },
  { id: 'browser', label: 'Browser', Component: Globe2 },
];

const REGISTRY: Record<string, IconOption> = ICON_OPTIONS.reduce(
  (acc, opt) => {
    acc[opt.id] = opt;
    return acc;
  },
  {} as Record<string, IconOption>,
);

// ─── Public helpers ──────────────────────────────────────────────────────────

/** Look up an icon by id — returns the requested icon or the default Folder. */
export function getFolderIcon(id: string | undefined | null): IconOption {
  if (id && REGISTRY[id]) return REGISTRY[id];
  return REGISTRY['folder'];
}

export function renderFolderIcon(
  id: string | undefined | null,
  props: { className?: string; strokeWidth?: number; open?: boolean } = {}
) {
  const { className, strokeWidth = 1.75, open } = props;
  // Special affordance: default "folder" icon flips between open/closed
  if ((!id || id === 'folder') && open) {
    return <FolderOpen className={className} strokeWidth={strokeWidth} />;
  }
  const { Component } = getFolderIcon(id);
  return <Component className={className} strokeWidth={strokeWidth} />;
}

// ─── Picker component ────────────────────────────────────────────────────────

interface IconPickerProps {
  value?: string | null;
  onChange: (id: string) => void;
  trigger?: React.ReactNode;
  align?: 'start' | 'center' | 'end';
}

export function IconPicker({ value, onChange, trigger, align = 'start' }: IconPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return ICON_OPTIONS;
    return ICON_OPTIONS.filter(
      (o) => o.label.toLowerCase().includes(q) || o.id.toLowerCase().includes(q)
    );
  }, [search]);

  const current = getFolderIcon(value);

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        {trigger ?? (
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-[12px] font-medium transition-colors hover:bg-[var(--color-surface-elevated)]"
            style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-secondary)' }}
            aria-label="Choose folder icon"
          >
            <current.Component className="h-4 w-4" strokeWidth={1.75} />
            <span>{current.label}</span>
          </button>
        )}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align={align}
          sideOffset={6}
          className="z-[60] w-[300px] overflow-hidden rounded-lg border shadow-2xl"
          style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
        >
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.12 }}
          >
            {/* Search input */}
            <div className="flex items-center gap-2 border-b px-3 py-2" style={{ borderColor: 'var(--color-border)' }}>
              <Search className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--color-text-tertiary)' }} />
              <input
                type="text"
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search icons..."
                className="w-full bg-transparent text-[12px] outline-none placeholder:text-[var(--color-text-tertiary)]"
                style={{ color: 'var(--color-text-primary)' }}
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="rounded p-0.5 hover:bg-[var(--color-surface-elevated)]"
                  style={{ color: 'var(--color-text-tertiary)' }}
                  aria-label="Clear search"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            {/* Icon grid */}
            <div className="max-h-[280px] overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <p className="px-2 py-6 text-center text-[12px]" style={{ color: 'var(--color-text-tertiary)' }}>
                  No icons match “{search}”.
                </p>
              ) : (
                <div className="grid grid-cols-7 gap-1">
                  {filtered.map((opt) => {
                    const isActive = opt.id === (value ?? 'folder');
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => { onChange(opt.id); setOpen(false); }}
                        title={opt.label}
                        aria-label={opt.label}
                        aria-pressed={isActive}
                        className="relative flex h-9 w-9 items-center justify-center rounded-md transition-colors hover:bg-[var(--color-surface-elevated)]"
                        style={{
                          color: isActive ? 'var(--color-accent-teal)' : 'var(--color-text-secondary)',
                          background: isActive ? 'var(--color-accent-teal-bg)' : undefined,
                        }}
                      >
                        <opt.Component className="h-4 w-4" strokeWidth={1.75} />
                        {isActive && (
                          <span className="absolute right-0.5 top-0.5">
                            <Check className="h-2.5 w-2.5" style={{ color: 'var(--color-accent-teal)' }} strokeWidth={3} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t px-3 py-2 text-[10.5px]" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-tertiary)' }}>
              <span>{filtered.length} of {ICON_OPTIONS.length} icons</span>
              <span className="font-mono">lucide-react</span>
            </div>
          </motion.div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
