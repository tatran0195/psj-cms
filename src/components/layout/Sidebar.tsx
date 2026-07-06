import { useState, useMemo, useCallback, useEffect } from 'react';
import * as Collapsible from '@radix-ui/react-collapsible';
import * as Tooltip from '@radix-ui/react-tooltip';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText,
  Code2,
  Terminal,
  ChevronRight,
  Plus,
  MinusCircle,
  BookOpen,
  Zap,
  Boxes,
  Rocket,
  X,
  Search,
  SearchX,
  Menu as MenuIcon,
  ArrowLeft,
  ArrowRight,
  Maximize2,
  Star,
  Clock,
  Palette,
} from 'lucide-react';
import type { TreeNode, SectionId } from '../../core/types';
import { sectionConfig } from '../../shared/data';
import { cn } from '../../utils/cn';
import { useRecents, useFavorites, toggleFavorite } from '../../lib/userPrefs';
import { renderFolderIcon, IconPicker } from '../ui/IconPicker';

interface SidebarProps {
  fullTree: TreeNode;
  activeSection: SectionId;
  activePath?: string;
  onNavigate?: (path: string) => void;
  onNewItem?: (parentPath: string, type: 'file' | 'folder') => void;
  onDeleteItem?: (path: string) => void;
  onChangeFolderIcon?: (path: string, iconId: string) => void;
  isReadOnly?: boolean;
  isMobileOpen?: boolean;
  onMobileClose?: () => void;
  onSectionChange?: (section: SectionId) => void;
}

const SECTION_TABS: { id: SectionId; label: string }[] = [
  { id: 'guides', label: 'Guides' },
  { id: 'api', label: 'API' },
  { id: 'architecture', label: 'Architecture' },
  { id: 'release-notes', label: 'Release Notes' },
];

function MobileSectionTabs({
  activeSection,
  onSectionChange,
}: {
  activeSection: SectionId;
  onSectionChange: (section: SectionId) => void;
}) {
  const sectionIcons: Record<SectionId, React.ReactNode> = {
    guides: <BookOpen className="h-3.5 w-3.5" strokeWidth={1.75} />,
    api: <Zap className="h-3.5 w-3.5" strokeWidth={1.75} />,
    architecture: <Boxes className="h-3.5 w-3.5" strokeWidth={1.75} />,
    'release-notes': <Rocket className="h-3.5 w-3.5" strokeWidth={1.75} />,
  };
  return (
    <div
      className="flex items-center gap-1 overflow-x-auto border-b px-2 py-2"
      style={{ borderColor: 'var(--color-border)' }}
      role="navigation"
      aria-label="Documentation sections"
    >
      {SECTION_TABS.map((tab) => {
        const isActive = activeSection === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => onSectionChange(tab.id)}
            className="flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] font-medium transition-colors"
            style={{
              color: isActive ? 'var(--color-accent-teal)' : 'var(--color-text-secondary)',
              background: isActive ? 'var(--color-accent-teal-bg)' : 'transparent',
            }}
            aria-current={isActive ? 'page' : undefined}
          >
            {sectionIcons[tab.id]}
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

// Directories that must be excluded from sidebar rendering
const EXCLUDED_DIRS = new Set(['assets', 'images', 'scratch', '_partials', '.hidden', 'node_modules', '.git']);

// File extensions that are media/binary — these do NOT appear in sidebar
const ASSET_EXTENSIONS = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.bmp', '.ico',
  '.pdf', '.zip', '.tar', '.gz', '.tgz',
  '.mp4', '.webm', '.mp3', '.wav',
  '.woff', '.woff2', '.ttf', '.eot', '.otf',
]);

// Icon mapping based on path/section/name
function getFileIcon(node: TreeNode, section: SectionId): React.ReactNode {
  const lower = node.name.toLowerCase();
  const pathLower = node.path.toLowerCase();

  // API endpoints
  if (section === 'api') {
    if (lower.includes('endpoint') || lower.match(/\.(get|post|put|delete|patch)\./i) || pathLower.includes('endpoints')) {
      return <Code2 className="h-[15px] w-[15px] shrink-0" strokeWidth={1.75} />;
    }
  }

  // SDK / architecture
  if (section === 'architecture') {
    if (lower.match(/sdk|typescript|python|go|rust|ruby|java/i)) {
      return <Terminal className="h-[15px] w-[15px] shrink-0" strokeWidth={1.75} />;
    }
  }

  return <FileText className="h-[15px] w-[15px] shrink-0" strokeWidth={1.75} />;
}

// Format display label: strip numeric prefixes (01-, 00-) and extension, use title if available
function getDisplayLabel(node: TreeNode): string {
  if (node.title) return node.title;
  // Strip leading numbers and dashes: "01-introduction" -> "introduction"
  let label = node.name.replace(/^\d+[-_]?/, '').replace(/\.md$/i, '').replace(/\.mdx$/i, '');
  // Convert kebab-case to Title Case
  label = label
    .split(/[-_]/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
  return label || node.name;
}

// Render a label with the matched query portion highlighted
function HighlightedLabel({ label, query }: { label: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{label}</>;
  const idx = label.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return <>{label}</>;
  const before = label.slice(0, idx);
  const match = label.slice(idx, idx + q.length);
  const after = label.slice(idx + q.length);
  return (
    <>
      {before}
      <mark
        className="rounded-sm bg-transparent font-semibold"
        style={{ color: 'var(--color-accent-teal)', background: 'var(--color-accent-teal-bg)' }}
      >
        {match}
      </mark>
      {after}
    </>
  );
}

// Determine if this file/folder should be included in sidebar
function shouldIncludeNode(name: string, node: TreeNode): boolean {
  if (node.isHidden) return false;
  // Exclude hidden directories (.prefixed)
  if (!node.isFile && name.startsWith('.')) return false;
  // Exclude system/asset directories
  if (!node.isFile && EXCLUDED_DIRS.has(name.toLowerCase())) return false;
  // Exclude asset files by extension
  if (node.isFile) {
    const ext = name.slice(name.lastIndexOf('.')).toLowerCase();
    if (ASSET_EXTENSIONS.has(ext)) return false;
  }
  return true;
}

// Sort children: sidebar_position ascending first, then alphabetical by label
function sortChildren(children: TreeNode[]): TreeNode[] {
  return [...children].sort((a, b) => {
    const posA = a.sidebar_position;
    const posB = b.sidebar_position;
    if (posA != null && posB != null) return posA - posB;
    if (posA != null) return -1;
    if (posB != null) return 1;
    // Fallback to alphabetical by title/display name
    const labelA = (a.title || a.name).toLowerCase();
    const labelB = (b.title || b.name).toLowerCase();
    return labelA.localeCompare(labelB);
  });
}

// Flatten the filtered + sorted section tree into an ordered list of document
// files — used for the Previous / Next pager at the bottom of articles.
export function getOrderedSectionFiles(
  root: TreeNode,
  section: SectionId
): { path: string; title: string }[] {
  const out: { path: string; title: string }[] = [];
  const walk = (n: TreeNode) => {
    if (n.isFile) {
      out.push({ path: n.path, title: getDisplayLabel(n) });
    } else {
      // children map preserves sorted insertion order
      for (const child of Object.values(n.children)) walk(child);
    }
  };
  for (const node of filterAndSortTree(root, section)) walk(node);
  return out;
}

// Check whether a node's display label matches the search query
function nodeMatchesQuery(node: TreeNode, query: string): boolean {
  if (!query) return true;
  const q = query.toLowerCase();
  const label = getDisplayLabel(node).toLowerCase();
  return label.includes(q) || node.name.toLowerCase().includes(q);
}

// Filter tree for a specific section, producing a clean, sorted tree.
// When `query` is provided, prune the tree to only branches that contain a match:
//  - a file is kept if its label matches
//  - a folder is kept if it matches OR any descendant matches
function filterAndSortTree(root: TreeNode, section: SectionId, query = ''): TreeNode[] {
  const sectionRoot = root.children[section];
  if (!sectionRoot) return [];

  const q = query.trim();

  function processNode(node: TreeNode): TreeNode | null {
    if (!shouldIncludeNode(node.name, node)) return null;

    const filteredChildren: TreeNode[] = [];
    for (const [childName, child] of Object.entries(node.children)) {
      const processed = processNode({ ...child, name: childName });
      if (processed) filteredChildren.push(processed);
    }

    const selfMatches = nodeMatchesQuery(node, q);

    // With an active query: drop this node if neither it nor any descendant matches
    if (q) {
      if (node.isFile) {
        if (!selfMatches) return null;
      } else if (!selfMatches && filteredChildren.length === 0) {
        return null;
      }
    }

    const sortedChildren = sortChildren(filteredChildren);
    const childrenMap: { [key: string]: TreeNode } = {};
    for (const c of sortedChildren) {
      childrenMap[c.name] = c;
    }

    return {
      ...node,
      children: childrenMap,
    };
  }

  const result: TreeNode[] = [];
  for (const [childName, child] of Object.entries(sectionRoot.children)) {
    const processed = processNode({ ...child, name: childName });
    if (processed) result.push(processed);
  }

  return sortChildren(result);
}

interface SidebarItemProps {
  node: TreeNode;
  depth: number;
  activePath: string;
  section: SectionId;
  onNavigate: (path: string) => void;
  onNewItem: (parentPath: string, type: 'file' | 'folder') => void;
  onDeleteItem: (path: string) => void;
  onChangeFolderIcon?: (path: string, iconId: string) => void;
  isReadOnly: boolean;
  onMobileClose?: () => void;
  filterQuery?: string;
  allExpanded?: boolean;
  onEnterRoot?: (folder: TreeNode) => void;
}

function SidebarItem({
  node,
  depth,
  activePath,
  section,
  onNavigate,
  onNewItem,
  onDeleteItem,
  onChangeFolderIcon,
  isReadOnly,
  onMobileClose,
  filterQuery = '',
  allExpanded = false,
  onEnterRoot,
}: SidebarItemProps) {
  const isFiltering = filterQuery.trim().length > 0;
  const [open, setOpen] = useState(() => {
    return activePath.startsWith(node.path);
  });

  // Re-evaluate open state when allExpanded toggles
  useEffect(() => {
    if (allExpanded) {
      setOpen(true);
    } else if (!allExpanded && !activePath.startsWith(node.path)) {
      setOpen(false);
    }
  }, [allExpanded, activePath, node.path]);
  const [hovered, setHovered] = useState(false);

  // While filtering, keep every folder expanded so matches are visible
  const folderOpen = isFiltering ? true : open;

  const childArray = useMemo(
    () => Object.values(node.children).sort((a, b) => {
      const posA = a.sidebar_position;
      const posB = b.sidebar_position;
      if (posA != null && posB != null) return posA - posB;
      if (posA != null) return -1;
      if (posB != null) return 1;
      return (a.title || a.name).localeCompare(b.title || b.name);
    }),
    [node.children]
  );

  const isActive = activePath === node.path;

  const label = getDisplayLabel(node);

  const handleClick = useCallback(() => {
    if (node.isFile) {
      onNavigate(node.path);
      onMobileClose?.();
    } else {
      setOpen((o) => !o);
    }
  }, [node, onNavigate, onMobileClose]);

  if (node.isFile) {
    return (
      <div
        className="group relative flex items-center"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <button
          onClick={handleClick}
          className={cn(
            'group/btn flex w-full items-center gap-2 rounded-md py-1.5 pr-2 text-left text-[13px] transition-colors',
            isActive ? 'font-medium' : 'hover:bg-[var(--color-surface-elevated)]'
          )}
          style={{
            paddingLeft: `${depth * 14 + 8}px`,
            color: isActive ? 'var(--color-accent-teal)' : 'var(--color-text-secondary)',
            background: isActive ? 'var(--color-accent-teal-bg)' : undefined,
          }}
          aria-current={isActive ? 'page' : undefined}
        >
          <span
            className="transition-colors"
            style={{ color: isActive ? 'var(--color-accent-teal)' : 'var(--color-text-tertiary)' }}
          >
            {getFileIcon(node, section)}
          </span>
          <span className="truncate">
            <HighlightedLabel label={label} query={filterQuery} />
          </span>
        </button>

        {/* Hover actions */}
        <AnimatePresence>
          {hovered && !isReadOnly && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.12 }}
              className="absolute right-1 flex items-center gap-0.5 rounded-md px-1 py-0.5"
              style={{ background: 'var(--color-surface)' }}
            >
              <Tooltip.Root>
                <Tooltip.Trigger asChild>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteItem(node.path);
                    }}
                    className="rounded p-1 transition-colors hover:bg-[var(--color-surface-elevated)] hover:text-[var(--color-text-primary)]"
                    style={{ color: 'var(--color-text-tertiary)' }}
                    aria-label={`Archive or remove ${label}`}
                  >
                    <MinusCircle className="h-3.5 w-3.5" />
                  </button>
                </Tooltip.Trigger>
                <Tooltip.Portal>
                  <Tooltip.Content
                    className="rounded px-1.5 py-0.5 text-[10px] shadow-lg"
                    style={{ background: 'var(--color-surface-elevated)', color: 'var(--color-text-primary)' }}
                    sideOffset={4}
                  >
                    Archive / Remove
                  </Tooltip.Content>
                </Tooltip.Portal>
              </Tooltip.Root>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // Folder / directory
  return (
    <Collapsible.Root open={folderOpen} onOpenChange={setOpen}>
      <div
        className="group relative flex items-center"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <Collapsible.Trigger asChild>
          <button
            onClick={handleClick}
            className="flex w-full items-center gap-1.5 rounded-md py-1.5 pr-2 text-left text-[13px] font-medium transition-colors hover:bg-[var(--color-surface-elevated)]"
            style={{
              paddingLeft: `${depth * 14 + 4}px`,
              color: folderOpen ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
            }}
          >
            <ChevronRight
              className={cn('h-3.5 w-3.5 shrink-0 transition-transform', folderOpen && 'rotate-90')}
              style={{ color: 'var(--color-text-tertiary)' }}
            />
            <span
              className="shrink-0"
              style={{ color: folderOpen ? 'var(--color-accent-teal)' : 'var(--color-text-tertiary)' }}
            >
              {renderFolderIcon(node.icon, {
                className: 'h-[15px] w-[15px]',
                strokeWidth: 1.75,
                open: folderOpen,
              })}
            </span>
            <span className="truncate">
              <HighlightedLabel label={label} query={filterQuery} />
            </span>
          </button>
        </Collapsible.Trigger>

        <AnimatePresence>
          {hovered && !isReadOnly && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.12 }}
              className="absolute right-1 flex items-center gap-0.5 rounded-md px-1 py-0.5"
              style={{ background: 'var(--color-surface)' }}
            >
              <Tooltip.Root>
                <Tooltip.Trigger asChild>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onNewItem(node.path, 'file');
                    }}
                    className="rounded p-1 transition-colors hover:bg-[var(--color-accent-teal-bg)] hover:text-[var(--color-accent-teal)]"
                    style={{ color: 'var(--color-text-tertiary)' }}
                    aria-label="New file"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </Tooltip.Trigger>
                <Tooltip.Portal>
                  <Tooltip.Content
                    className="rounded px-1.5 py-0.5 text-[10px] shadow-lg"
                    style={{ background: 'var(--color-surface-elevated)', color: 'var(--color-text-primary)' }}
                    sideOffset={4}
                  >
                    New file or folder
                  </Tooltip.Content>
                </Tooltip.Portal>
              </Tooltip.Root>

              <Tooltip.Root>
                <Tooltip.Trigger asChild>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteItem(node.path);
                    }}
                    className="rounded p-1 transition-colors hover:bg-[var(--color-surface-elevated)] hover:text-[var(--color-text-primary)]"
                    style={{ color: 'var(--color-text-tertiary)' }}
                    aria-label={`Archive or remove ${label} bundle`}
                  >
                    <MinusCircle className="h-3.5 w-3.5" />
                  </button>
                </Tooltip.Trigger>
                <Tooltip.Portal>
                  <Tooltip.Content
                    className="rounded px-1.5 py-0.5 text-[10px] shadow-lg"
                    style={{ background: 'var(--color-surface-elevated)', color: 'var(--color-text-primary)' }}
                    sideOffset={4}
                  >
                    Archive folder bundle
                  </Tooltip.Content>
                </Tooltip.Portal>
              </Tooltip.Root>

              {/* Set as root (zoom into folder) */}
              {onEnterRoot && Object.keys(node.children).length > 0 && (
                <Tooltip.Root>
                  <Tooltip.Trigger asChild>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onEnterRoot(node);
                      }}
                      className="rounded p-1 transition-colors hover:bg-[var(--color-accent-teal-bg)]"
                      style={{ color: 'var(--color-text-tertiary)' }}
                      aria-label={`Zoom into ${label}`}
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                    </button>
                  </Tooltip.Trigger>
                  <Tooltip.Portal>
                    <Tooltip.Content
                      className="rounded px-1.5 py-0.5 text-[10px] shadow-lg"
                      style={{ background: 'var(--color-surface-elevated)', color: 'var(--color-text-primary)' }}
                      sideOffset={4}
                    >
                      Zoom into folder
                    </Tooltip.Content>
                  </Tooltip.Portal>
                </Tooltip.Root>
              )}

              {/* Customize folder icon */}
              {onChangeFolderIcon && (
                <IconPicker
                  value={node.icon}
                  onChange={(id) => onChangeFolderIcon(node.path, id)}
                  align="end"
                  trigger={
                    <button
                      onClick={(e) => e.stopPropagation()}
                      className="rounded p-1 transition-colors hover:bg-[var(--color-accent-teal-bg)] hover:text-[var(--color-accent-teal)]"
                      style={{ color: 'var(--color-text-tertiary)' }}
                      aria-label={`Change icon for ${label}`}
                      title="Change folder icon"
                    >
                      <Palette className="h-3.5 w-3.5" />
                    </button>
                  }
                />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Collapsible.Content forceMount asChild>
        <motion.div
          initial={false}
          animate={{
            height: folderOpen ? 'auto' : 0,
            opacity: folderOpen ? 1 : 0,
          }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="overflow-hidden"
        >
          <div className="mt-0.5 space-y-0.5">
            {childArray.map((child) => (
              <SidebarItem
                key={child.path}
                node={{ ...child, name: child.name }}
                depth={depth + 1}
                activePath={activePath}
                section={section}
                onNavigate={onNavigate}
                onNewItem={onNewItem}
                onDeleteItem={onDeleteItem}
                onChangeFolderIcon={onChangeFolderIcon}
                isReadOnly={isReadOnly}
                onMobileClose={onMobileClose}
                filterQuery={filterQuery}
                allExpanded={allExpanded}
              />
            ))}
          </div>
        </motion.div>
      </Collapsible.Content>
    </Collapsible.Root>
  );
}

// ─── Favorites + Recently viewed quick access ───────────────────────────────

function QuickAccessRow({
  isActive,
  onClick,
  icon,
  label,
  onRemove,
}: {
  isActive: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  onRemove?: () => void;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      className="group relative flex items-center"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <button
        onClick={onClick}
        className={cn(
          'flex w-full items-center gap-2 rounded-md py-1.5 pl-2 pr-7 text-left text-[13px] transition-colors',
          !isActive && 'hover:bg-[var(--color-surface-elevated)]'
        )}
        style={{
          color: isActive ? 'var(--color-accent-teal)' : 'var(--color-text-secondary)',
          background: isActive ? 'var(--color-accent-teal-bg)' : undefined,
          fontWeight: isActive ? 500 : 400,
        }}
        aria-current={isActive ? 'page' : undefined}
      >
        <span className="shrink-0">{icon}</span>
        <span className="truncate">{label}</span>
      </button>

      {/* Inline remove — same UX as the archive icon on file rows */}
      {onRemove && hovered && (
        <button
          onClick={(e) => { e.stopPropagation(); onRemove(); }}
          className="absolute right-1 rounded p-1 transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]"
          style={{ color: 'var(--color-text-tertiary)' }}
          aria-label={`Remove ${label}`}
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}

function QuickAccess({ activePath, onNavigate }: { activePath: string; onNavigate: (path: string) => void }) {
  const favorites = useFavorites();
  const recents = useRecents();

  const favoritePaths = new Set(favorites.map((f) => f.path));
  const recentItems = recents.filter((r) => r.path !== activePath && !favoritePaths.has(r.path)).slice(0, 4);

  if (favorites.length === 0 && recentItems.length === 0) return null;

  return (
    <div
      className="shrink-0 border-t px-2 py-2"
      style={{ borderColor: 'var(--color-border)', background: 'var(--color-surface)' }}
    >
      <div className="max-h-[42vh] overflow-y-auto">
        {favorites.length > 0 && (
          <Section label="Favorites" icon={<Star className="h-3 w-3" fill="currentColor" />} accent="#f59e0b">
            {favorites.map((f) => (
              <QuickAccessRow
                key={f.path}
                isActive={activePath === f.path}
                onClick={() => onNavigate(f.path)}
                icon={<Star className="h-[13px] w-[13px]" fill="#f59e0b" style={{ color: '#f59e0b' }} strokeWidth={1.75} />}
                label={f.title}
                onRemove={() => toggleFavorite(f.path, f.title)}
              />
            ))}
          </Section>
        )}

        {recentItems.length > 0 && (
          <Section label="Recent" icon={<Clock className="h-3 w-3" />}>
            {recentItems.map((r) => (
              <QuickAccessRow
                key={r.path}
                isActive={activePath === r.path}
                onClick={() => onNavigate(r.path)}
                icon={<Clock className="h-[13px] w-[13px]" style={{ color: 'var(--color-text-tertiary)' }} strokeWidth={1.75} />}
                label={r.title}
              />
            ))}
          </Section>
        )}
      </div>
    </div>
  );
}

function Section({
  label,
  icon,
  accent,
  children,
}: {
  label: string;
  icon: React.ReactNode;
  accent?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(true);
  return (
    <div className="mb-1">
      <button
        onClick={() => setOpen((o) => !o)}
        className="mb-0.5 flex w-full items-center gap-1.5 rounded-md px-2 py-1 text-[10.5px] font-semibold uppercase tracking-wider transition-colors hover:bg-[var(--color-surface-elevated)]/60"
        style={{ color: accent || 'var(--color-text-tertiary)' }}
        aria-expanded={open}
      >
        <span className="opacity-80">{icon}</span>
        <span>{label}</span>
        <ChevronRight className={cn('ml-auto h-3 w-3 opacity-60 transition-transform', open && 'rotate-90')} />
      </button>
      {open && <div className="space-y-px">{children}</div>}
    </div>
  );
}

function SidebarContent({
  fullTree,
  activeSection,
  activePath = '',
  onNavigate = () => {},
  onNewItem = () => {},
  onDeleteItem = () => {},
  onChangeFolderIcon,
  isReadOnly = false,
  onMobileClose,
}: {
  fullTree: TreeNode;
  activeSection: SectionId;
  activePath?: string;
  onNavigate?: (path: string) => void;
  onNewItem?: (parentPath: string, type: 'file' | 'folder') => void;
  onDeleteItem?: (path: string) => void;
  onChangeFolderIcon?: (path: string, iconId: string) => void;
  isReadOnly?: boolean;
  onMobileClose?: () => void;
}) {
  const [filterQuery, setFilterQuery] = useState('');
  const [allExpanded, setAllExpanded] = useState(false);
  // Folder root mode: when set, the sidebar shows only this folder's children
  const [rootFolder, setRootFolder] = useState<TreeNode | null>(null);

  const handleExpandAll = useCallback(() => {
    setAllExpanded(true);
  }, []);

  const handleCollapseAll = useCallback(() => {
    setAllExpanded(false);
  }, []);

  const sectionTree = useMemo(
    () => filterAndSortTree(fullTree, activeSection, filterQuery),
    [fullTree, activeSection, filterQuery]
  );
  const isFiltering = filterQuery.trim().length > 0;
  const cfg = sectionConfig[activeSection];

  // When the active path changes and we're zoomed into a folder, check if the path
  // is still inside that folder. If not, exit root mode.
  // Only reset root folder on section change
  useEffect(() => {
    setFilterQuery('');
    setRootFolder(null);
  }, [activeSection]);

  const handleEnterRoot = useCallback((folder: TreeNode) => {
    setRootFolder(folder);
    setFilterQuery('');
    setAllExpanded(true);
  }, []);

  const handleExitRoot = useCallback(() => {
    setRootFolder(null);
  }, []);

  const sectionIcons: Record<SectionId, React.ReactNode> = {
    guides: <BookOpen className="h-4 w-4" strokeWidth={1.75} />,
    api: <Zap className="h-4 w-4" strokeWidth={1.75} />,
    architecture: <Boxes className="h-4 w-4" strokeWidth={1.75} />,
    'release-notes': <Rocket className="h-4 w-4" strokeWidth={1.75} />,
  };

  // Get the children for root folder mode
  const rootChildren = useMemo(() => {
    if (!rootFolder) return null;
    return Object.values(rootFolder.children)
      .filter((c) => !c.isHidden)
      .sort((a, b) => {
        if (a.sidebar_position != null && b.sidebar_position != null) return a.sidebar_position - b.sidebar_position;
        if (a.sidebar_position != null) return -1;
        if (b.sidebar_position != null) return 1;
        return (a.title || a.name).localeCompare(b.title || b.name);
      });
  }, [rootFolder]);

  const rootLabel = rootFolder ? getDisplayLabel(rootFolder) : '';

  return (
    <div className="flex h-full flex-col">
      {/* Section header */}
      <div className="border-b" style={{ borderColor: 'var(--color-border)' }}>
        {/* Root folder back button */}
        {rootFolder && (
          <div className="flex items-center gap-2 border-b px-4 py-2.5" style={{ borderColor: 'var(--color-border)' }}>
            <button
              onClick={handleExitRoot}
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] font-medium transition-colors hover:bg-[var(--color-surface-elevated)]"
              style={{ color: 'var(--color-accent-teal)' }}
            >
              <ArrowLeft className="h-3.5 w-3.5" />Back to {cfg.label}
            </button>
          </div>
        )}

        {/* Root folder title or section header */}
        <div className="px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {rootFolder ? (
                <div className="flex items-center gap-2 min-w-0">
                  <ArrowRight className="h-4 w-4 shrink-0 text-[var(--color-accent-teal)]" strokeWidth={2} />
                  <span className="truncate text-[13px] font-bold" style={{ color: 'var(--color-text-primary)' }}>
                    {rootLabel}
                  </span>
                </div>
              ) : (
                <>
                  <span style={{ color: 'var(--color-accent-teal)' }}>{sectionIcons[activeSection]}</span>
                  <div className="flex flex-col leading-tight">
                    <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-tertiary)' }}>
                      Section
                    </span>
                    <span className="truncate text-[13px] font-bold" style={{ color: 'var(--color-text-primary)' }}>
                      {cfg.label}
                    </span>
                  </div>
                </>
              )}
            </div>
            {sectionTree.length > 0 && !rootFolder && (
              <div className="flex items-center gap-0.5 shrink-0">
                <Tooltip.Root>
                  <Tooltip.Trigger asChild>
                    <button
                      onClick={allExpanded ? handleCollapseAll : handleExpandAll}
                      className="rounded p-1 transition-colors hover:bg-[var(--color-surface-elevated)]"
                      style={{ color: 'var(--color-text-tertiary)' }}
                      aria-label={allExpanded ? 'Collapse all' : 'Expand all'}
                    >
                      <MenuIcon className="h-3.5 w-3.5" />
                    </button>
                  </Tooltip.Trigger>
                  <Tooltip.Portal>
                    <Tooltip.Content className="rounded px-1.5 py-0.5 text-[10px] shadow-lg" style={{ background: 'var(--color-surface-elevated)', color: 'var(--color-text-primary)' }} sideOffset={4}>
                      {allExpanded ? 'Collapse all' : 'Expand all'}
                    </Tooltip.Content>
                  </Tooltip.Portal>
                </Tooltip.Root>
              </div>
            )}
          </div>

          {/* Filter box */}
          <div
            className="mt-3 flex items-center gap-2 rounded-md border px-2.5 py-1.5 transition-colors focus-within:border-[var(--color-accent-teal)]"
            style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg)' }}
          >
            <Search className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--color-text-tertiary)' }} />
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder={rootFolder ? `Filter ${rootLabel}...` : 'Filter this section...'}
              aria-label="Filter sidebar items"
              className="w-full min-w-0 bg-transparent text-[12px] outline-none placeholder:text-[var(--color-text-tertiary)]"
              style={{ color: 'var(--color-text-primary)' }}
            />
            {isFiltering && (
              <button
                onClick={() => setFilterQuery('')}
                className="shrink-0 rounded p-0.5 transition-colors hover:bg-[var(--color-surface-elevated)]"
                style={{ color: 'var(--color-text-tertiary)' }}
                aria-label="Clear filter"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tree */}
      <div className="flex-1 overflow-y-auto px-2 py-3">
        {sectionTree.length === 0 ? (
          isFiltering ? (
            <div className="flex flex-col items-center gap-2 px-3 py-8 text-center">
              <SearchX className="h-7 w-7 opacity-30" strokeWidth={1.5} style={{ color: 'var(--color-text-tertiary)' }} />
              <p className="text-[12px]" style={{ color: 'var(--color-text-secondary)' }}>
                No items match "{filterQuery.trim()}"
              </p>
              <button
                onClick={() => setFilterQuery('')}
                className="text-[11px] font-medium"
                style={{ color: 'var(--color-accent-teal)' }}
              >
                Clear filter
              </button>
            </div>
          ) : (
            <div className="px-3 py-8 text-center text-[12px]" style={{ color: 'var(--color-text-tertiary)' }}>
              No documents in this section yet.
            </div>
          )
        ) : rootFolder && rootChildren ? (
          /* Root folder mode: show only this folder's children */
          <div className="space-y-0.5">
            {!isReadOnly && !isFiltering && (
              <button
                onClick={() => onNewItem(rootFolder.path, 'file')}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-[12px] font-medium transition-colors hover:bg-[var(--color-surface-elevated)]"
                style={{ color: 'var(--color-accent-teal)' }}
              >
                <Plus className="h-3.5 w-3.5" />
                New document in {rootLabel}
              </button>
            )}
            {rootChildren.length === 0 ? (
              <div className="px-3 py-6 text-center text-[12px]" style={{ color: 'var(--color-text-tertiary)' }}>
                This folder is empty.
              </div>
            ) : (
              rootChildren.map((node) => (
                <SidebarItem
                  key={node.path}
                  node={node}
                  depth={0}
                  activePath={activePath}
                  section={activeSection}
                  onNavigate={onNavigate}
                  onNewItem={onNewItem}
                  onDeleteItem={onDeleteItem}
                  onChangeFolderIcon={onChangeFolderIcon}
                  isReadOnly={isReadOnly}
                  onMobileClose={onMobileClose}
                  filterQuery={filterQuery}
                  allExpanded={allExpanded}
                  onEnterRoot={handleEnterRoot}
                />
              ))
            )}
          </div>
        ) : (
          /* Normal section tree */
          <div className="space-y-0.5">
            {!isReadOnly && !isFiltering && (
              <button
                onClick={() => onNewItem(activeSection, 'file')}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-[12px] font-medium transition-colors hover:bg-[var(--color-surface-elevated)]"
                style={{ color: 'var(--color-accent-teal)' }}
              >
                <Plus className="h-3.5 w-3.5" />
                New document
              </button>
            )}
            {sectionTree.map((node) => (
              <SidebarItem
                key={node.path}
                node={node}
                depth={0}
                activePath={activePath}
                section={activeSection}
                onNavigate={onNavigate}
                onNewItem={onNewItem}
                onDeleteItem={onDeleteItem}
                onChangeFolderIcon={onChangeFolderIcon}
                isReadOnly={isReadOnly}
                onMobileClose={onMobileClose}
                filterQuery={filterQuery}
                allExpanded={allExpanded}
                onEnterRoot={handleEnterRoot}
              />
            ))}
          </div>
        )}
      </div>

      {/* Quick Access — pinned at the bottom (hidden while filtering / zoomed) */}
      {!isFiltering && !rootFolder && (
        <QuickAccess activePath={activePath} onNavigate={(p) => { onNavigate(p); onMobileClose?.(); }} />
      )}
    </div>
  );
}

export function Sidebar({
  fullTree,
  activeSection,
  activePath = '',
  onNavigate = () => {},
  onNewItem = () => {},
  onDeleteItem = () => {},
  onChangeFolderIcon,
  isReadOnly = false,
  isMobileOpen = false,
  onMobileClose,
  onSectionChange,
}: SidebarProps) {
  const [sidebarWidth, setSidebarWidth] = useState(280);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = sidebarWidth;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const delta = moveEvent.clientX - startX;
      const newWidth = Math.max(200, Math.min(480, startWidth + delta));
      setSidebarWidth(newWidth);
      document.documentElement.style.setProperty('--sidebar-width', `${newWidth}px`);
    };

    const handleMouseUp = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  }, [sidebarWidth]);

  const handleDoubleClick = useCallback(() => {
    setSidebarWidth(280);
    document.documentElement.style.setProperty('--sidebar-width', '280px');
  }, []);

  const sidebarInner = (
    <SidebarContent
      fullTree={fullTree}
      activeSection={activeSection}
      activePath={activePath}
      onNavigate={onNavigate}
      onNewItem={onNewItem}
      onDeleteItem={onDeleteItem}
      onChangeFolderIcon={onChangeFolderIcon}
      isReadOnly={isReadOnly}
      onMobileClose={onMobileClose}
    />
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className="group/sidebar relative hidden h-[calc(100vh-var(--topbar-height))] shrink-0 flex-col border-r lg:flex"
        style={{
          width: `${sidebarWidth}px`,
          borderColor: 'var(--color-border)',
          background: 'var(--color-surface)',
          position: 'sticky',
          top: 'var(--topbar-height)',
        }}
      >
        {sidebarInner}

        {/* Resize edge — invisible hit strip; on hover/drag the sidebar edge
            itself lights up as a 1px accent line (no separate grip element) */}
        <div
          onMouseDown={handleMouseDown}
          onDoubleClick={handleDoubleClick}
          className="group/edge absolute -right-1 bottom-0 top-0 z-30 w-2 cursor-col-resize"
          title="Drag to resize (double-click to reset)"
        >
          <div
            className="absolute right-1 top-0 h-full w-px opacity-0 transition-opacity duration-150 group-hover/edge:opacity-100 group-active/edge:opacity-100"
            style={{ background: 'var(--color-accent-teal)' }}
          />
        </div>
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {isMobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
              onClick={onMobileClose}
              aria-hidden
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="fixed left-0 top-0 z-50 flex h-full w-[280px] max-w-[85vw] flex-col shadow-2xl lg:hidden"
              style={{ background: 'var(--color-surface)' }}
              role="dialog"
              aria-modal="true"
              aria-label="Navigation"
            >
              <div className="flex h-14 items-center justify-between border-b px-4" style={{ borderColor: 'var(--color-border)' }}>
                <span className="text-[13px] font-bold" style={{ color: 'var(--color-text-primary)' }}>
                  Navigation
                </span>
                <button
                  onClick={onMobileClose}
                  className="rounded-md p-1.5 transition-colors hover:bg-[var(--color-surface-elevated)]"
                  aria-label="Close navigation"
                >
                  <X className="h-4 w-4" style={{ color: 'var(--color-text-secondary)' }} />
                </button>
              </div>
              {onSectionChange && (
                <MobileSectionTabs activeSection={activeSection} onSectionChange={onSectionChange} />
              )}
              <div className="flex flex-1 flex-col overflow-hidden">{sidebarInner}</div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
