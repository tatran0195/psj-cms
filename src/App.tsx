/**
 * PSJ Docs Platform — Application Shell
 * 
 * This is the root application component that wires together all features.
 * It handles global state, providers, and the main layout structure.
 * 
 * Architecture: Feature-Sliced Design (FSD)
 * @see https://feature-sliced.design/
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import * as Tooltip from '@radix-ui/react-tooltip';
import { AnimatePresence, motion } from 'framer-motion';
import { Sun, Moon, Shield, Edit3, GitCompare, History, Plus, Keyboard } from 'lucide-react';

// Feature imports
import { Topbar, Sidebar, getOrderedSectionFiles } from './features/navigation';
import {
  AssetManagerModal,
  SearchModal,
  type CommandAction,
  HistoryModal,
  NewItemModal,
  ConfirmModal,
  PageSettingsWorkspace,
} from './features/modals';
// Feature imports — components & hooks
import { ArticleView, ApiReferenceView, SectionLanding, InlineToc, parseDoc } from './features/documents';

// Core types
import type { DocContent, Commit, TreeNode, SectionId } from './core/types';

// Shared data
import { fullTree, mockAssets, sectionConfig, getDocument, getTemplate } from './shared/data';
import { SplitScreenEditor } from './features/editor';
import { DiffViewer } from './features/advanced';
import {
  ErrorBoundary,
  ToastProvider,
  useToast,
  ScrollToTop,
  ShortcutHelp,
} from './features/shared-ui';
import { TableOfContents } from './features/documents';
import { parseFrontmatter, stringifyFrontmatter } from './lib/frontmatter';
import { registerAsset, extractAssetRefs } from './shared/data/assetRegistry';
// Note: App.tsx still imports from ./lib/ and ./utils/ which are the shared infrastructure layer.
import { useSeo } from './lib/seo';
import { pushRecent } from './lib/userPrefs';
import {
  useKeyboardShortcuts,
  shortcutLabel,
  type ShortcutAction,
} from './utils/keyboardShortcuts';

type View = 'read' | 'edit' | 'diff';

// ─── Helpers ───────────────────────────────────────────────────────────────

function pruneTree(node: TreeNode, deleted: Set<string>): TreeNode {
  const children: { [key: string]: TreeNode } = {};
  for (const [name, child] of Object.entries(node.children)) {
    if (deleted.has(child.path)) continue;
    children[name] = pruneTree(child, deleted);
  }
  return { ...node, children };
}

function insertNode(
  root: TreeNode,
  parentPath: string,
  child: TreeNode,
): TreeNode {
  if (root.path === parentPath) {
    return { ...root, children: { ...root.children, [child.name]: child } };
  }
  let changed = false;
  const children: { [key: string]: TreeNode } = {};
  for (const [name, node] of Object.entries(root.children)) {
    const next = insertNode(node, parentPath, child);
    if (next !== node) changed = true;
    children[name] = next;
  }
  return changed ? { ...root, children } : root;
}

function pathLabel(path: string): string {
  const last = path.split('/').filter(Boolean).pop() || path;
  return last.replace(/^\d+[-_]?/, '').replace(/\.mdx?$/i, '').replace(/[-_]/g, ' ');
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* quota exceeded — silently ignore */
  }
}

// ─── Section Defaults ──────────────────────────────────────────────────────

const sectionDefaults: Record<SectionId, string> = {
  guides: 'guides/getting-started/01-introduction.md',
  api: 'api/overview/01-authentication.md',
  architecture: 'architecture/00-overview.md',
  'release-notes': 'release-notes/v2.1.0.md',
};

const sectionLandingPaths: Record<SectionId, string> = {
  guides: 'guides/',
  api: 'api/',
  architecture: 'architecture/',
  'release-notes': 'release-notes/',
};

// ─── Scroll to Top on Navigation ───────────────────────────────────────────

function ScrollToTopOnNav({ path }: { path: string }) {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [path]);
  return null;
}

// ─── Dark Mode Hook ─────────────────────────────────────────────────────────

function useDarkMode() {
  const [dark, setDarkState] = useState(() => {
    try {
      return localStorage.getItem('psj-theme') !== 'light';
    } catch {
      return true;
    }
  });
  const setDark = useCallback((v: boolean) => {
    setDarkState(v);
    try {
      localStorage.setItem('psj-theme', v ? 'dark' : 'light');
    } catch {
      /* quota */
    }
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);
  return { dark, setDark };
}

// ─── Unload Warning Hook ───────────────────────────────────────────────────

function useUnloadWarning(condition: boolean) {
  useEffect(() => {
    if (!condition) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [condition]);
}

// ─── App Inner (with Toast context) ────────────────────────────────────────

function AppInner() {
  const { dark, setDark } = useDarkMode();
  const { addToast } = useToast();
  const [activeSection, setActiveSection] = useState<SectionId>(() => {
    const p = loadJson<string>('psj-last-path', sectionDefaults.guides);
    const s = p.split('/')[0] as SectionId;
    return sectionConfig[s] ? s : 'guides';
  });
  const [activePath, setActivePath] = useState(() =>
    loadJson<string>('psj-last-path', sectionDefaults.guides)
  );
  const [view, setView] = useState<View>('read');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [assetsOpen, setAssetsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [shortcutHelpOpen, setShortcutHelpOpen] = useState(false);
  const [currentBranch, setCurrentBranch] = useState('main');
  const [currentLocale, setCurrentLocale] = useState<'en' | 'ja'>(() =>
    loadJson<'en' | 'ja'>('psj-locale', 'en')
  );
  const [edits, setEdits] = useState<Record<string, string>>(() =>
    loadJson('psj-edits', {})
  );
  const [diffOldVersion, setDiffOldVersion] = useState<string | undefined>(
    undefined
  );
  const [newItem, setNewItem] = useState<{ open: boolean; parent: string }>({
    open: false,
    parent: '',
  });
  const [itemToDelete, setItemToDelete] = useState<string | null>(null);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [deletedPaths, setDeletedPaths] = useState<Set<string>>(() =>
    new Set(loadJson<string[]>('psj-deleted', []))
  );
  const [deletedAssets, setDeletedAssets] = useState<Set<string>>(new Set());
  const [customNodes, setCustomNodes] = useState<Record<string, TreeNode>>(() =>
    loadJson('psj-custom-nodes', {})
  );
  const [folderIcons, setFolderIcons] = useState<Record<string, string>>(() =>
    loadJson('psj-folder-icons', {})
  );

  // ── Session persistence ───────────────────────────────────────────────────
  useEffect(() => { saveJson('psj-edits', edits); }, [edits]);
  useEffect(() => { saveJson('psj-deleted', Array.from(deletedPaths)); }, [deletedPaths]);
  useEffect(() => { saveJson('psj-custom-nodes', customNodes); }, [customNodes]);
  useEffect(() => { saveJson('psj-last-path', activePath); }, [activePath]);
  useEffect(() => { saveJson('psj-locale', currentLocale); }, [currentLocale]);

  const editKey = `${currentLocale}:${activePath}`;

  // ── Document resolution ───────────────────────────────────────────────────
  const doc: DocContent = useMemo(() => {
    const base = getDocument(activePath, currentLocale);
    const editMarkdown = edits[editKey];
    return editMarkdown ? { ...base, markdown: editMarkdown } : base;
  }, [activePath, edits, currentLocale, editKey]);

  // ── Tree with overlays ───────────────────────────────────────────────────
  const visibleTree = useMemo(() => {
    let tree = fullTree;
    for (const node of Object.values(customNodes)) {
      tree = insertNode(tree, node.path.split('/').slice(0, -1).join('/'), node);
    }
    tree = pruneTree(tree, deletedPaths);

    const applyOverlays = (node: TreeNode): TreeNode => {
      let next: TreeNode = {
        ...node,
        icon: folderIcons[node.path] ?? node.icon,
        children: Object.fromEntries(
          Object.entries(node.children).map(([k, v]) => [k, applyOverlays(v)])
        ),
      };
      if (node.isFile && edits[`${currentLocale}:${node.path}`]) {
        const fm = parseDoc(edits[`${currentLocale}:${node.path}`], node.path);
        const label =
          (fm.frontmatter.sidebar_label as string) ||
          (fm.frontmatter.title as string);
        next = {
          ...next,
          title: label || next.title,
          sidebar_position:
            typeof fm.frontmatter.sidebar_position === 'number'
              ? fm.frontmatter.sidebar_position
              : next.sidebar_position,
          isHidden: fm.isDraft ? true : next.isHidden,
        };
      }
      return next;
    };
    return applyOverlays(tree);
  }, [deletedPaths, folderIcons, customNodes, edits, currentLocale]);

  const visibleAssets = useMemo(
    () => mockAssets.filter((a) => !deletedAssets.has(a.hash)),
    [deletedAssets]
  );

  const currentAssetRefs = useMemo(
    () => extractAssetRefs(doc.markdown),
    [doc.markdown]
  );
  const currentPageAssetCount = useMemo(
    () => visibleAssets.filter((a: { path: string }) => currentAssetRefs.includes(a.path)).length,
    [visibleAssets, currentAssetRefs]
  );

  const deleteTargetIsFolder =
    itemToDelete !== null && !/\.[a-z0-9]+$/i.test(itemToDelete);
  const showLanding = activePath.endsWith('/');
  const hasUnsavedEdits = Object.keys(edits).length > 0;

  const parsed = useMemo(
    () => parseDoc(doc.markdown, doc.path),
    [doc.markdown, doc.path]
  );
  const stats = parsed.stats;

  // ── Unsaved changes warning ───────────────────────────────────────────────
  useUnloadWarning(hasUnsavedEdits);

  // ── SEO ───────────────────────────────────────────────────────────────────
  useSeo(
    showLanding
      ? {
          title: sectionConfig[activeSection].label,
          description: `Browse all ${sectionConfig[activeSection].label} documentation.`,
          type: 'website',
          path: activePath,
        }
      : {
          title: parsed.title,
          description: parsed.description,
          type: 'article',
          path: activePath,
        }
  );

  // ── Track recents ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (!showLanding && view === 'read') {
      pushRecent(activePath, parsed.title);
    }
  }, [activePath, showLanding, view, parsed.title]);

  // ── Breadcrumb JSON-LD ────────────────────────────────────────────────────
  useEffect(() => {
    const id = 'psj-breadcrumb-jsonld';
    document.getElementById(id)?.remove();
    if (showLanding) return;
    const parts = activePath.split('/').filter(Boolean);
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = id;
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: parts.map((part, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name:
          i === parts.length - 1
            ? parsed.title
            : part.replace(/^\d+[-_]?/, '').replace(/[-_]/g, ' '),
        item: `${window.location.origin}/${parts.slice(0, i + 1).join('/')}`,
      })),
    });
    document.head.appendChild(script);
    return () => {
      document.getElementById(id)?.remove();
    };
  }, [activePath, showLanding, parsed.title]);

  // ─ Deletion ──────────────────────────────────────────────────────────────
  const confirmDelete = useCallback(() => {
    if (!itemToDelete) return;
    setDeletedPaths((prev) => {
      const n = new Set(prev);
      n.add(itemToDelete);
      return n;
    });
    setCustomNodes((prev) => {
      const next = { ...prev };
      for (const key of Object.keys(next)) {
        const p = key.includes(':') ? key.split(':').slice(1).join(':') : key;
        if (p === itemToDelete || p.startsWith(itemToDelete + '/')) delete next[key];
      }
      return next;
    });
    setEdits((prev) => {
      const next = { ...prev };
      for (const key of Object.keys(next)) {
        const p = key.includes(':') ? key.split(':').slice(1).join(':') : key;
        if (p === itemToDelete || p.startsWith(itemToDelete + '/')) delete next[key];
      }
      return next;
    });
    addToast(
      `Archived "${pathLabel(itemToDelete)}" — recoverable from branch history.`,
      'warning'
    );
    if (activePath === itemToDelete || activePath.startsWith(itemToDelete + '/')) {
      setActivePath(sectionDefaults[activeSection]);
      setView('read');
    }
    setItemToDelete(null);
  }, [itemToDelete, activePath, activeSection, addToast]);

  // ── Navigation ────────────────────────────────────────────────────────────
  const handleSectionLanding = useCallback((s: SectionId) => {
    setActiveSection(s);
    setActivePath(sectionLandingPaths[s]);
    setView('read');
    setMobileSidebarOpen(false);
  }, []);

  const handleNavigate = useCallback((p: string) => {
    const section = p.split('/')[0] as SectionId;
    if (sectionConfig[section]) setActiveSection(section);
    setActivePath(p);
    setView('read');
    setMobileSidebarOpen(false);
  }, []);

  const handleNewItem = useCallback((parent: string) => {
    setNewItem({ open: true, parent });
  }, []);

  const handleCreateItem = useCallback(
    (params: { name: string; type: 'file' | 'folder'; templateId: string; icon?: string }) => {
      const parent = (newItem.parent || activeSection).replace(/\/$/, '');
      const newPath = `${parent}/${params.name}`;

      if (customNodes[newPath] || deletedPaths.has(newPath)) {
        addToast(`"${params.name}" already exists in this folder.`, 'error');
        return;
      }

      const displayTitle = params.name
        .replace(/\.mdx?$/i, '')
        .replace(/[-_]/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

      const node: TreeNode = {
        name: params.name,
        path: newPath,
        isFile: params.type === 'file',
        title: displayTitle,
        sidebar_position: 999,
        icon: params.type === 'folder' ? params.icon : undefined,
        section: activeSection,
        children: {},
      };
      setCustomNodes((prev) => ({ ...prev, [newPath]: node }));

      if (params.type === 'folder' && params.icon) {
        setFolderIcons((prev) => ({ ...prev, [newPath]: params.icon! }));
      }

      if (params.type === 'file') {
        const template = getTemplate(params.templateId);
        const { body } = parseFrontmatter(template?.default_content ?? `# ${displayTitle}\n\n`);
        const seeded =
          stringifyFrontmatter({ title: displayTitle, description: '' }) +
          '\n' +
          body
            .replace(/^#\s+.*\n+/, `# ${displayTitle}\n\n`)
            .replace(/^\n+/, '');
        setEdits((prev) => ({ ...prev, [`${currentLocale}:${newPath}`]: seeded }));
        handleNavigate(newPath);
        setTimeout(() => setView('edit'), 50);
        addToast(`Created "${params.name}" — opening editor.`, 'success');
      } else {
        addToast(`Folder "${params.name}" created.`, 'success');
      }
      setNewItem((s) => ({ ...s, open: false }));
    },
    [addToast, newItem.parent, activeSection, customNodes, deletedPaths, handleNavigate, currentLocale]
  );

  // ── Ordered files for pager ──────────────────────────────────────────────
  const orderedFiles = useMemo(
    () => getOrderedSectionFiles(visibleTree, activeSection),
    [visibleTree, activeSection]
  );
  const currentIndex = orderedFiles.findIndex((f) => f.path === activePath);
  const prevDoc = currentIndex > 0 ? orderedFiles[currentIndex - 1] : null;
  const nextDoc =
    currentIndex >= 0 && currentIndex < orderedFiles.length - 1
      ? orderedFiles[currentIndex + 1]
      : null;

  // ── Command palette commands ──────────────────────────────────────────────
  const commands: CommandAction[] = useMemo(
    () => [
      {
        id: 'edit',
        label: 'Edit this page',
        icon: <Edit3 className="h-4 w-4" strokeWidth={1.75} />,
        category: 'Actions',
        shortcut: shortcutLabel('edit'),
        action: () => setView('edit'),
      },
      {
        id: 'diff',
        label: 'Compare versions',
        icon: <GitCompare className="h-4 w-4" strokeWidth={1.75} />,
        category: 'Actions',
        shortcut: shortcutLabel('diff'),
        action: () => {
          setDiffOldVersion(undefined);
          setView('diff');
        },
      },
      {
        id: 'history',
        label: 'View commit history',
        icon: <History className="h-4 w-4" strokeWidth={1.75} />,
        category: 'Actions',
        shortcut: shortcutLabel('history'),
        action: () => setHistoryOpen(true),
      },
      {
        id: 'new',
        label: 'Create new document',
        icon: <Plus className="h-4 w-4" strokeWidth={1.75} />,
        category: 'Actions',
        shortcut: shortcutLabel('new-doc'),
        action: () => handleNewItem(activeSection),
      },
      {
        id: 'shortcuts',
        label: 'Keyboard shortcuts',
        icon: <Keyboard className="h-4 w-4" strokeWidth={1.75} />,
        category: 'Interface',
        action: () => setShortcutHelpOpen(true),
      },
      {
        id: 'reset-workspace',
        label: 'Reset local workspace',
        icon: <History className="h-4 w-4" strokeWidth={1.75} />,
        category: 'Interface',
        action: () => {
          setEdits({});
          setDeletedPaths(new Set());
          setCustomNodes({});
          setFolderIcons({});
          ['psj-edits', 'psj-deleted', 'psj-custom-nodes', 'psj-folder-icons'].forEach((k) => {
            try {
              localStorage.removeItem(k);
            } catch {
              /* ignore */
            }
          });
          addToast('Local workspace reset — branch restored to HEAD.', 'success');
        },
      },
      {
        id: 'theme',
        label: `Switch to ${dark ? 'light' : 'dark'} mode`,
        icon: dark ? (
          <Sun className="h-4 w-4" strokeWidth={1.75} />
        ) : (
          <Moon className="h-4 w-4" strokeWidth={1.75} />
        ),
        category: 'Interface',
        shortcut: shortcutLabel('theme'),
        action: () => setDark(!dark),
      },
      ...Object.entries(sectionConfig).map(([id, cfg]) => ({
        id: `nav-${id}`,
        label: `Go to ${cfg.label}`,
        icon: <span>{cfg.emoji}</span> as React.ReactNode,
        category: 'Navigation',
        action: () => handleSectionLanding(id as SectionId),
      })),
    ],
    [dark, setDark, activeSection, handleNewItem, handleSectionLanding, addToast]
  );

  // ── Keyboard Shortcuts ────────────────────────────────────────────────────
  const handleShortcut = useCallback(
    (action: ShortcutAction) => {
      switch (action) {
        case 'search':
          setSearchOpen(true);
          break;
        case 'edit':
          if (view === 'read' && !showLanding) setView('edit');
          break;
        case 'diff':
          if (view === 'read' && !showLanding) {
            setDiffOldVersion(undefined);
            setView('diff');
          }
          break;
        case 'history':
          setHistoryOpen(true);
          break;
        case 'new-doc':
          handleNewItem(activeSection);
          break;
        case 'assets':
          setAssetsOpen(true);
          break;
        case 'theme':
          setDark(!dark);
          break;
        case 'help':
          setShortcutHelpOpen(true);
          break;
        case 'nav-prev': {
          const idx = orderedFiles.findIndex((f) => f.path === activePath);
          if (idx > 0) handleNavigate(orderedFiles[idx - 1].path);
          break;
        }
        case 'nav-next': {
          const idx = orderedFiles.findIndex((f) => f.path === activePath);
          if (idx >= 0 && idx < orderedFiles.length - 1)
            handleNavigate(orderedFiles[idx + 1].path);
          break;
        }
      }
    },
    [
      view,
      dark,
      setDark,
      activePath,
      handleNavigate,
      handleNewItem,
      activeSection,
      orderedFiles,
      showLanding,
    ]
  );

  useKeyboardShortcuts(handleShortcut);

  return (
    <div className="flex min-h-screen flex-col" style={{ background: 'var(--color-bg)' }}>
      <ScrollToTopOnNav path={`${activePath}-${view}`} />

      <Topbar
        activeSection={activeSection}
        onSectionChange={handleSectionLanding}
        onOpenAssets={() => setAssetsOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
        onToggleMobileSidebar={() => setMobileSidebarOpen(true)}
        isClientRelease={true}
        currentBranch={currentBranch}
        onBranchChange={setCurrentBranch}
        pageAssetCount={currentPageAssetCount}
        currentLocale={currentLocale}
        onLocaleChange={setCurrentLocale}
      />

      <div className="flex flex-1">
        <Sidebar
          fullTree={visibleTree}
          activeSection={activeSection}
          activePath={activePath}
          onNavigate={handleNavigate}
          onNewItem={handleNewItem}
          onDeleteItem={(p) => setItemToDelete(p)}
          onChangeFolderIcon={(path, iconId) => {
            setFolderIcons((prev) => {
              const next = { ...prev, [path]: iconId };
              try {
                localStorage.setItem('psj-folder-icons', JSON.stringify(next));
              } catch {
                /* quota */
              }
              return next;
            });
            addToast(`Folder icon updated.`, 'success');
          }}
          isReadOnly={false}
          isMobileOpen={mobileSidebarOpen}
          onMobileClose={() => setMobileSidebarOpen(false)}
          onSectionChange={handleSectionLanding}
        />

        <main className="flex min-w-0 flex-1 flex-col">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${view}-${activePath}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-1 flex-col"
            >
              {view === 'diff' ? (
                <DiffViewer
                  doc={doc}
                  fixedOldVersion={diffOldVersion}
                  onBack={() => setView('read')}
                />
              ) : view === 'edit' ? (
                <SplitScreenEditor
                  doc={doc}
                  onBack={() => setView('read')}
                  onSave={(md: string) => {
                    setEdits((prev) => ({ ...prev, [editKey]: md }));
                    addToast('Changes committed successfully.', 'success');
                  }}
                  onInsertAsset={() => setAssetsOpen(true)}
                  currentLocale={currentLocale}
                  onLocaleChange={setCurrentLocale}
                  onUploadImage={async (file: File) => {
                    const dataUri = await new Promise<string>((resolve, reject) => {
                      const reader = new FileReader();
                      reader.onload = () => resolve(reader.result as string);
                      reader.onerror = reject;
                      reader.readAsDataURL(file);
                    });
                    const assetPath = `/assets/${file.name.replace(/\s+/g, '-')}`;
                    registerAsset(assetPath, dataUri);
                    addToast(`Image "${file.name}" attached to document.`, 'success');
                    return assetPath;
                  }}
                />
              ) : showLanding ? (
                <SectionLanding
                  section={activeSection}
                  root={visibleTree}
                  onNavigate={handleNavigate}
                />
              ) : (
                <>
                  <div
                    className="flex items-start gap-2 border-b px-4 py-2.5 text-[11px] leading-snug sm:px-6 sm:text-[12px]"
                    style={{
                      borderColor: 'var(--color-border)',
                      background: 'var(--color-accent-teal-bg)',
                      color: 'var(--color-accent-teal)',
                    }}
                  >
                    <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>
                      <strong>Offline Client Release Mode:</strong> Internal draft
                      histories, unselected release branches, and orphan content blobs
                      have been mathematically scrubbed via SHA-256 GC for absolute IP
                      protection.
                    </span>
                  </div>
                  <InlineToc content={parsed.body} />
                  {activeSection === 'api' ? (
                    <ApiReferenceView
                      doc={doc}
                      currentBranch={currentBranch}
                      onEdit={() => setView('edit')}
                      onCompare={() => {
                        setDiffOldVersion(undefined);
                        setView('diff');
                      }}
                      onOpenHistory={() => setHistoryOpen(true)}
                      onOpenWorkspaceSettings={() => setWorkspaceOpen(true)}
                      prev={prevDoc}
                      next={nextDoc}
                      onNavigate={handleNavigate}
                    />
                  ) : (
                    <ArticleView
                      doc={doc}
                      section={activeSection}
                      currentBranch={currentBranch}
                      onEdit={() => setView('edit')}
                      onCompare={() => {
                        setDiffOldVersion(undefined);
                        setView('diff');
                      }}
                      onOpenHistory={() => setHistoryOpen(true)}
                      onOpenWorkspaceSettings={() => setWorkspaceOpen(true)}
                      prev={prevDoc}
                      next={nextDoc}
                      onNavigate={handleNavigate}
                    />
                  )}
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Right sidebar TOC — desktop only (non-API pages) */}
        {view === 'read' && !showLanding && activeSection !== 'api' && (
          <aside
            className="hidden w-[var(--toc-width)] shrink-0 overflow-y-auto border-l py-8 pl-6 pr-4 xl:block"
            style={{
              borderColor: 'var(--color-border)',
              position: 'sticky',
              top: 'var(--topbar-height)',
              height: 'calc(100vh - var(--topbar-height))',
            }}
          >
            <TableOfContents content={doc.markdown} />
            <div
              className="mt-8 rounded-lg border p-3"
              style={{ borderColor: 'var(--color-border)', background: 'var(--color-surface)' }}
            >
              <p
                className="mb-2 text-[10px] font-bold uppercase tracking-widest"
                style={{ color: 'var(--color-text-tertiary)' }}
              >
                Document Info
              </p>
              <div
                className="space-y-1.5 text-[11px]"
                style={{ color: 'var(--color-text-tertiary)' }}
              >
                <div className="flex justify-between">
                  <span>Words</span>
                  <span className="font-medium" style={{ color: 'var(--color-text-secondary)' }}>
                    {stats.words}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Read time</span>
                  <span className="font-medium" style={{ color: 'var(--color-text-secondary)' }}>
                    {stats.readingTime}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Branch</span>
                  <span
                    className="font-mono text-[10px] font-semibold"
                    style={{ color: 'var(--color-accent-teal)' }}
                  >
                    {currentBranch}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Author</span>
                  <span className="font-medium" style={{ color: 'var(--color-text-secondary)' }}>
                    {doc.author}
                  </span>
                </div>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Floating buttons */}
      <ScrollToTop />
      <button
        onClick={() => setDark(!dark)}
        className="fixed bottom-5 right-5 z-30 flex h-10 w-10 items-center justify-center rounded-full border shadow-lg transition-all hover:scale-105"
        style={{
          borderColor: 'var(--color-border)',
          background: 'var(--color-surface)',
          color: 'var(--color-text-secondary)',
        }}
        aria-label="Toggle dark mode"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={dark ? 'moon' : 'sun'}
            initial={{ rotate: -90, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            exit={{ rotate: 90, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </motion.span>
        </AnimatePresence>
      </button>

      {/* Modals */}
      <AssetManagerModal
        open={assetsOpen}
        onOpenChange={setAssetsOpen}
        assets={visibleAssets}
        currentMarkdown={doc.markdown}
        onDeleteAsset={(hash) => {
          setDeletedAssets((p) => {
            const n = new Set(p);
            n.add(hash);
            return n;
          });
          addToast('Asset blob removed from storage.', 'info');
        }}
        onUpload={(asset) =>
          addToast(`Asset "${asset.filename}" uploaded successfully.`, 'success')
        }
      />
      <SearchModal
        open={searchOpen}
        onOpenChange={setSearchOpen}
        tree={visibleTree}
        onNavigate={(p: string) => handleNavigate(p)}
        commands={commands}
        locale={currentLocale}
      />
      <HistoryModal
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        doc={doc}
        onCompareCommit={(commit: Commit) => {
          setDiffOldVersion(commit.version);
          setHistoryOpen(false);
          setView('diff');
        }}
      />
      <NewItemModal
        open={newItem.open}
        onOpenChange={(o) => setNewItem((s) => ({ ...s, open: o }))}
        parentPath={newItem.parent || activeSection}
        onCreate={handleCreateItem}
      />
      <ConfirmModal
        open={itemToDelete !== null}
        onOpenChange={(o) => !o && setItemToDelete(null)}
        title={deleteTargetIsFolder ? 'Archive Folder Bundle?' : 'Archive Document?'}
        description={
          itemToDelete
            ? `Remove "${pathLabel(itemToDelete)}" from the ${sectionConfig[activeSection].label}.`
            : ''
        }
        details={
          deleteTargetIsFolder ? (
            <span>
              The folder <code className="font-mono text-[12px]">{itemToDelete}</code> and
              all nested documents will be removed from the nav tree. Version history
              preserved.
            </span>
          ) : (
            <span>
              Document{' '}
              <code className="font-mono text-[12px]">{itemToDelete}</code> will be
              archived. Its commit history remains recoverable.
            </span>
          )
        }
        confirmLabel={deleteTargetIsFolder ? 'Archive Bundle' : 'Archive Document'}
        variant={deleteTargetIsFolder ? 'danger' : 'warning'}
        iconName={deleteTargetIsFolder ? 'alert' : 'archive'}
        onConfirm={confirmDelete}
      />
      <PageSettingsWorkspace
        open={workspaceOpen}
        onOpenChange={setWorkspaceOpen}
        doc={doc}
        onChangeMarkdown={(md) => setEdits((prev) => ({ ...prev, [editKey]: md }))}
        currentBranch={currentBranch}
        onEdit={() => setView('edit')}
        onCompare={() => {
          setDiffOldVersion(undefined);
          setView('diff');
        }}
        onOpenHistory={() => setHistoryOpen(true)}
        onDelete={() => setItemToDelete(activePath)}
      />
      <ShortcutHelp
        open={shortcutHelpOpen}
        onOpenChange={setShortcutHelpOpen}
      />
    </div>
  );
}

// ─── App (with providers) ──────────────────────────────────────────────────

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <Tooltip.Provider delayDuration={200}>
          <AppInner />
        </Tooltip.Provider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
