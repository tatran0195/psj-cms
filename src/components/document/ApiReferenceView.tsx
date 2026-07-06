import { useMemo, useState } from 'react';
import { MarkdownRenderer } from './MarkdownRenderer';
import { TableOfContents } from './TableOfContents';
import type { PagerLink } from './PagerNav';
import { CodeTabs } from './CodeTabs';
import type { DocContent, Commit } from '../../core/types';
import { parseDoc } from '../../lib/content';
import { sectionConfig } from '../../shared/data';
import {
  Edit3,
  Home,
  ChevronRight,
  ChevronLeft,
  Share2,
  Check,
  Zap,
  Shield,
  Database,
  Settings2,
  Star,
} from 'lucide-react';
import { useIsFavorite, toggleFavorite } from '../../lib/userPrefs';
import { FeedbackWidget } from './FeedbackWidget';

interface ApiReferenceViewProps {
  doc: DocContent;
  currentBranch: string;
  onEdit: () => void;
  onCompare?: () => void;
  onOpenHistory?: () => void;
  onOpenWorkspaceSettings?: () => void;
  prev?: PagerLink | null;
  next?: PagerLink | null;
  onNavigate?: (path: string) => void;
}

function Breadcrumb({ path, onNavigate }: { path: string; onNavigate?: (path: string) => void }) {
  const parts = path.split('/').filter(Boolean);
  const cfg = sectionConfig.api;
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-1 gap-y-1 text-[12px]" style={{ color: 'var(--color-text-tertiary)' }}>
      <button onClick={() => onNavigate?.('api/')} className="transition-colors hover:text-[var(--color-accent-teal)]">
        <Home className="h-3 w-3 shrink-0" />
      </button>
      <ChevronRight className="h-3 w-3 shrink-0" />
      <button onClick={() => onNavigate?.('api/')} className="flex items-center gap-1 transition-colors hover:text-[var(--color-accent-teal)]">
        <span>{cfg.emoji}</span>
        <span>{cfg.label}</span>
      </button>
      {parts.slice(1).map((part, i) => {
        const isLast = i === parts.length - 2;
        const subPath = parts.slice(0, i + 2).join('/');
        const label = part.replace(/^\d+[-_]?/, '').replace(/\.md$/i, '').replace(/[-_]/g, ' ');
        return (
          <span key={i} className="flex items-center gap-1">
            <ChevronRight className="h-3 w-3 shrink-0" />
            {isLast || !onNavigate ? (
              <span className="font-medium" style={{ color: 'var(--color-text-primary)' }}>{label.replace(/\b\w/g, (c) => c.toUpperCase())}</span>
            ) : (
              <button onClick={() => onNavigate(subPath)} className="capitalize transition-colors hover:text-[var(--color-accent-teal)]">{label}</button>
            )}
          </span>
        );
      })}
    </nav>
  );
}

function extractCodeExamples(markdown: string) {
  const body = markdown.replace(/^#\s+.*\n+/, '');
  const regex = /```(\w+)?\n([\s\S]*?)```/g;
  const items: { label: string; language?: string; code: string }[] = [];
  let match: RegExpExecArray | null;
  let index = 0;
  while ((match = regex.exec(body)) !== null) {
    index += 1;
    const lang = match[1] || 'text';
    const code = match[2].replace(/\n$/, '');
    const label =
      lang === 'http' ? 'Request' :
      lang === 'ts' || lang === 'tsx' ? 'TypeScript' :
      lang === 'js' ? 'JavaScript' :
      lang === 'json' ? 'Response' :
      lang === 'bash' ? 'CLI' :
      `${lang.toUpperCase()} ${index}`;
    items.push({ label, language: lang, code });
  }
  return items;
}

function extractApiMeta(markdown: string) {
  const endpointMatch = markdown.match(/`(GET|POST|PUT|PATCH|DELETE)\s+([^`]+)`/i);
  const method = endpointMatch?.[1]?.toUpperCase() || 'API';
  const path = endpointMatch?.[2] || '/v1/...';
  const authRequired = /bearer token|authorization/i.test(markdown);
  const hasErrorCodes = /error codes/i.test(markdown);
  return { method, path, authRequired, hasErrorCodes };
}

export function ApiReferenceView({ doc, currentBranch, onEdit, onOpenWorkspaceSettings, prev, next, onNavigate }: ApiReferenceViewProps) {
  const latestCommit: Commit | undefined = doc.history[0];
  const [shared, setShared] = useState(false);
  const favorite = useIsFavorite(doc.path);

  // Single source of truth for title / description / body
  const parsed = parseDoc(doc.markdown, doc.path);
  const { title, description, body: bodyMarkdown } = parsed;
  const codeExamples = useMemo(() => extractCodeExamples(doc.markdown), [doc.markdown]);
  const apiMeta = useMemo(() => extractApiMeta(doc.markdown), [doc.markdown]);

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setShared(true);
    setTimeout(() => setShared(false), 2000);
  };

  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8 xl:px-10">
      <Breadcrumb path={doc.path} onNavigate={onNavigate} />

      {/* Meta row: badges (left) + page actions (right) */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold" style={{ background: 'var(--color-accent-blue-bg)', color: 'var(--color-accent-blue)' }}>
            {currentBranch} · {latestCommit?.version || 'v2.1.0'}
          </span>
          {doc.isLocaleFallback && (
            <span
              className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold"
              style={{ background: 'rgba(245, 158, 11, 0.12)', color: '#f59e0b' }}
              title="This page is falling back to English because no localized version exists yet."
            >
              EN fallback
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[11px] font-bold" style={{ background: 'rgba(239,68,68,0.12)', color: apiMeta.method === 'GET' ? '#10b981' : apiMeta.method === 'POST' ? '#3b82f6' : apiMeta.method === 'DELETE' ? '#ef4444' : '#f59e0b' }}>
            {apiMeta.method}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 print:hidden" aria-label="Page actions">
              <button
                onClick={onEdit}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-white transition-colors hover:opacity-90"
                style={{ background: 'var(--color-accent-teal)' }}
                aria-label="Edit this page"
                title="Edit this page"
              >
                <Edit3 className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={handleShare}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors hover:bg-[var(--color-surface-elevated)]"
                style={{
                  borderColor: shared ? 'var(--color-accent-teal)' : 'var(--color-border)',
                  color: shared ? 'var(--color-accent-teal)' : 'var(--color-text-secondary)',
                }}
                aria-label={shared ? 'Link copied' : 'Share page'}
                title={shared ? 'Copied!' : 'Share'}
              >
                {shared ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
              </button>
              <button
                onClick={() => toggleFavorite(doc.path, title)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors hover:bg-[var(--color-surface-elevated)]"
                style={{
                  borderColor: favorite ? '#f59e0b' : 'var(--color-border)',
                  color: favorite ? '#f59e0b' : 'var(--color-text-secondary)',
                }}
                aria-label={favorite ? 'Remove from favorites' : 'Add to favorites'}
                title={favorite ? 'Unfavorite' : 'Favorite'}
              >
                <Star className="h-3.5 w-3.5" fill={favorite ? '#f59e0b' : 'none'} />
              </button>
              {onOpenWorkspaceSettings && (
                <button
                  onClick={onOpenWorkspaceSettings}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors hover:bg-[var(--color-surface-elevated)]"
                  style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-secondary)' }}
                  aria-label="Page Workspace Settings"
                  title="Page Workspace"
                >
                  <Settings2 className="h-3.5 w-3.5" />
                </button>
              )}

              {/* Prev / Next navigation */}
              <span className="mx-0.5 h-5 w-px" style={{ background: 'var(--color-border)' }} aria-hidden />
              <button
                onClick={() => prev && onNavigate?.(prev.path)}
                disabled={!prev}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors enabled:hover:bg-[var(--color-surface-elevated)] disabled:cursor-not-allowed disabled:opacity-35"
                style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-secondary)' }}
                aria-label={prev ? `Previous: ${prev.title}` : 'No previous page'}
                title={prev ? `Previous: ${prev.title}` : 'No previous page'}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => next && onNavigate?.(next.path)}
                disabled={!next}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors enabled:hover:bg-[var(--color-surface-elevated)] disabled:cursor-not-allowed disabled:opacity-35"
                style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-secondary)' }}
                aria-label={next ? `Next: ${next.title}` : 'No next page'}
                title={next ? `Next: ${next.title}` : 'No next page'}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
        </div>
      </div>

      <div className="mt-2 grid gap-8 xl:grid-cols-[minmax(0,1fr)_380px]">
        {/* Left column: article */}
        <div className="min-w-0">
          <h1 className="text-[26px] font-bold leading-tight tracking-tight sm:text-[32px] xl:text-[40px]" style={{ color: 'var(--color-text-primary)' }}>
            {title}
          </h1>

          {/* Page description */}
          {description && (
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed" style={{ color: 'var(--color-text-tertiary)' }}>
              {description}
            </p>
          )}

          <article className="mt-6 max-w-3xl">
            <MarkdownRenderer content={bodyMarkdown} />
          </article>

          {/* Feedback — parity with ArticleView */}
          <div className="max-w-3xl">
            <FeedbackWidget path={doc.path} />
          </div>
        </div>

        {/* Right column: sticky code/examples */}
        <aside className="hidden xl:block">
          <div className="sticky top-[calc(var(--topbar-height)+24px)] space-y-4">
            <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--color-border)', background: 'var(--color-surface)' }}>
              <div className="border-b px-4 py-3" style={{ borderColor: 'var(--color-border)', background: 'var(--color-surface-elevated)' }}>
                <div className="flex items-center gap-2">
                  <Zap className="h-4 w-4" style={{ color: 'var(--color-accent-blue)' }} />
                  <span className="text-[12px] font-bold uppercase tracking-wider" style={{ color: 'var(--color-text-primary)' }}>Live Example</span>
                </div>
                <p className="mt-1 font-mono text-[11px]" style={{ color: 'var(--color-text-tertiary)' }}>
                  {apiMeta.method} {apiMeta.path}
                </p>
              </div>
              <div className="p-0">
                {codeExamples.length > 0 ? (
                  <CodeTabs items={codeExamples} compact />
                ) : (
                  <div className="px-4 py-8 text-center text-[12px]" style={{ color: 'var(--color-text-tertiary)' }}>
                    No code examples embedded in this page yet.
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-xl border p-4" style={{ borderColor: 'var(--color-border)', background: 'var(--color-surface)' }}>
              <p className="mb-3 text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--color-text-tertiary)' }}>Endpoint Summary</p>
              <div className="space-y-2 text-[12px]" style={{ color: 'var(--color-text-secondary)' }}>
                <div className="flex items-center justify-between gap-3"><span className="inline-flex items-center gap-1.5"><Database className="h-3.5 w-3.5" />Method</span><span className="font-mono font-semibold" style={{ color: 'var(--color-text-primary)' }}>{apiMeta.method}</span></div>
                <div className="flex items-center justify-between gap-3"><span>Path</span><span className="font-mono text-[11px]" style={{ color: 'var(--color-accent-blue)' }}>{apiMeta.path}</span></div>
                <div className="flex items-center justify-between gap-3"><span className="inline-flex items-center gap-1.5"><Shield className="h-3.5 w-3.5" />Auth</span><span className="font-medium" style={{ color: apiMeta.authRequired ? '#f59e0b' : '#10b981' }}>{apiMeta.authRequired ? 'Required' : 'Not required'}</span></div>
                <div className="flex items-center justify-between gap-3"><span>Error codes</span><span className="font-medium" style={{ color: 'var(--color-text-primary)' }}>{apiMeta.hasErrorCodes ? 'Documented' : '—'}</span></div>
              </div>
            </div>

            <div className="rounded-xl border p-4" style={{ borderColor: 'var(--color-border)', background: 'var(--color-surface)' }}>
              <TableOfContents content={bodyMarkdown} />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
