import type { SectionId, TreeNode } from '../../core/types';
import { sectionConfig } from '../../shared/data';
import { BookOpen, Zap, Boxes, Rocket, ChevronRight, FileText, ArrowRight } from 'lucide-react';

interface SectionLandingProps {
  section: SectionId;
  root: TreeNode;
  onNavigate: (path: string) => void;
}

const icons: Record<SectionId, React.ReactNode> = {
  guides: <BookOpen className="h-6 w-6" strokeWidth={1.75} />,
  api: <Zap className="h-6 w-6" strokeWidth={1.75} />,
  architecture: <Boxes className="h-6 w-6" strokeWidth={1.75} />,
  'release-notes': <Rocket className="h-6 w-6" strokeWidth={1.75} />,
};

const accentColors: Record<SectionId, string> = {
  guides: '#14b8a6',
  api: '#3b82f6',
  architecture: '#8b5cf6',
  'release-notes': '#f59e0b',
};

const descs: Record<SectionId, string> = {
  guides: 'Step-by-step tutorials, conceptual overviews, and deployment guides to help you get started and go deep with the PSJ Docs Platform.',
  api: 'Complete REST and GraphQL API documentation. Authentication, endpoints, rate limits, and SDK reference for programmatic access.',
  architecture: 'System design, component architecture, internal data flows, and official client SDK documentation for TypeScript, Python, Go, and Rust.',
  'release-notes': 'Cumulative changelogs for every version. Track feature additions, bug fixes, performance improvements, and security patches.',
};

export function SectionLanding({ section, root, onNavigate }: SectionLandingProps) {
  const cfg = sectionConfig[section];
  const sectionRoot = root.children[section];

  // Same ordering rules as the sidebar: sidebar_position asc, then alphabetical
  const bySidebarOrder = (a: TreeNode, b: TreeNode) => {
    if (a.sidebar_position != null && b.sidebar_position != null) return a.sidebar_position - b.sidebar_position;
    if (a.sidebar_position != null) return -1;
    if (b.sidebar_position != null) return 1;
    return (a.title || a.name).localeCompare(b.title || b.name);
  };

  const children = sectionRoot
    ? Object.values(sectionRoot.children).filter((c) => !c.isHidden).sort(bySidebarOrder)
    : [];
  const hasContent = children.length > 0;

  // Gather first-level subdirectories as quick links
  const subdirs = children.filter((c) => !c.isFile);
  const firstFiles = children.filter((c) => c.isFile).slice(0, 5);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-10 lg:py-16">
      {/* Hero */}
      <div className="flex items-center gap-4">
        <div
          className="flex h-14 w-14 items-center justify-center rounded-2xl border-2"
          style={{ borderColor: `${accentColors[section]}33`, background: `${accentColors[section]}15`, color: accentColors[section] }}
        >
          {icons[section]}
        </div>
        <div>
          <span className="text-[14px] font-semibold uppercase tracking-wider" style={{ color: accentColors[section] }}>
            {section}
          </span>
          <h1 className="text-[28px] font-bold tracking-tight sm:text-[34px]" style={{ color: 'var(--color-text-primary)' }}>
            {cfg.label}
          </h1>
        </div>
      </div>

      <p className="mt-4 max-w-2xl text-[14.5px] leading-relaxed" style={{ color: 'var(--color-text-secondary)' }}>
        {descs[section]}
      </p>

      {/* Quick links to subdirectories */}
      {subdirs.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-3 text-[13px] font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-tertiary)' }}>
            Browse by category
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {subdirs.map((dir) => {
              const label = dir.title || dir.name.replace(/^\d+[-_]?/, '').replace(/[-_]/g, ' ');
              const fileCount = Object.values(dir.children).filter((c) => c.isFile && !c.isHidden).length;
              return (
                <button
                  key={dir.path}
                  onClick={() => {
                    const firstFile = Object.values(dir.children)
                      .filter((c) => c.isFile && !c.isHidden)
                      .sort(bySidebarOrder)[0];
                    if (firstFile) onNavigate(firstFile.path);
                  }}
                  className="group rounded-lg border p-4 text-left transition-all hover:border-[var(--color-accent-teal)]/50 hover:shadow-md"
                  style={{ borderColor: 'var(--color-border)', background: 'var(--color-surface)' }}
                >
                  <span className="flex items-center justify-between">
                    <span className="text-[14px] font-semibold transition-colors group-hover:text-[var(--color-accent-teal)]" style={{ color: 'var(--color-text-primary)' }}>
                      {label}
                    </span>
                    <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" style={{ color: 'var(--color-text-tertiary)' }} />
                  </span>
                  <span className="mt-1 block text-[12px]" style={{ color: 'var(--color-text-tertiary)' }}>
                    {fileCount} document{fileCount !== 1 ? 's' : ''}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* First documents */}
      {firstFiles.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-3 text-[13px] font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-tertiary)' }}>
            Quick start
          </h2>
          <div className="space-y-1">
            {firstFiles.map((file) => {
              const label = file.title || file.name.replace(/^\d+[-_]?/, '').replace(/\.md$/i, '').replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
              return (
                <button
                  key={file.path}
                  onClick={() => onNavigate(file.path)}
                  className="group flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-[13.5px] transition-colors hover:bg-[var(--color-surface-elevated)]"
                  style={{ color: 'var(--color-text-secondary)' }}
                >
                  <FileText className="h-4 w-4 shrink-0" style={{ color: 'var(--color-text-tertiary)' }} strokeWidth={1.75} />
                  <span className="transition-colors group-hover:text-[var(--color-accent-teal)]">{label}</span>
                  <ArrowRight className="ml-auto h-3.5 w-3.5 opacity-0 transition-all group-hover:opacity-100" style={{ color: 'var(--color-accent-teal)' }} />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {!hasContent && (
        <div className="mt-10 rounded-lg border border-dashed p-8 text-center" style={{ borderColor: 'var(--color-border)' }}>
          <p className="text-[14px]" style={{ color: 'var(--color-text-tertiary)' }}>
            This section is empty. Use the <strong>+</strong> button in the sidebar to create the first document.
          </p>
        </div>
      )}

      {/* Usage stats */}
      <div className="mt-10 flex flex-wrap gap-6 text-[12px]" style={{ color: 'var(--color-text-tertiary)' }}>
        <span>
          Documents: <strong className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>{Object.values(sectionRoot?.children || {}).filter((c) => c.isFile).length}</strong>
        </span>
        <span>
          Categories: <strong className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>{subdirs.length}</strong>
        </span>
        <span>
          Branch: <strong className="font-mono" style={{ color: 'var(--color-accent-teal)' }}>main</strong>
        </span>
      </div>
    </div>
  );
}
