import { useState } from 'react';
import { MarkdownRenderer } from './MarkdownRenderer';
import type { DocContent, Commit } from '../../core/types';
import type { PagerLink } from './PagerNav';
import { parseDoc } from '../../lib/content';
import type { SectionId } from '../../core/types';
import { sectionConfig } from '../../shared/data';
import {
  Edit3,
  Home,
  ChevronRight,
  ChevronLeft,
  Share2,
  Check,
  Settings2,
  Star,
} from 'lucide-react';
import { useIsFavorite, toggleFavorite } from '../../lib/userPrefs';
import { FeedbackWidget } from './FeedbackWidget';

interface ArticleViewProps {
  doc: DocContent;
  section: SectionId;
  onEdit: () => void;
  onCompare?: () => void;
  onOpenHistory?: () => void;
  onOpenWorkspaceSettings?: () => void;
  currentBranch: string;
  prev?: PagerLink | null;
  next?: PagerLink | null;
  onNavigate?: (path: string) => void;
}

function Breadcrumb({ section, path, onNavigate }: { section: SectionId; path: string; onNavigate?: (path: string) => void }) {
  const cfg = sectionConfig[section];
  const parts = path.split('/').filter(Boolean);
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-1 gap-y-1 text-[12px]" style={{ color: 'var(--color-text-tertiary)' }}>
      <button onClick={() => onNavigate?.(`${section}/`)} className="transition-colors hover:text-[var(--color-accent-teal)]">
        <Home className="h-3 w-3 shrink-0" />
      </button>
      <ChevronRight className="h-3 w-3 shrink-0" />
      <button
        onClick={() => onNavigate?.(`${section}/`)}
        className="flex items-center gap-1 transition-colors hover:text-[var(--color-accent-teal)]"
      >
        <span>{cfg.emoji}</span>
        <span>{cfg.label}</span>
      </button>
      {parts.slice(1).map((part, i) => {
        const isLast = i === parts.length - 2;
        const subPath = parts.slice(0, i + 2).join('/');
        return (
          <span key={i} className="flex items-center gap-1">
            <ChevronRight className="h-3 w-3 shrink-0" />
            {isLast || !onNavigate ? (
              <span className="font-medium" style={{ color: 'var(--color-text-primary)' }}>
                {part.replace(/^\d+[-_]?/, '').replace(/\.md$/i, '').replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
              </span>
            ) : (
              <button
                onClick={() => onNavigate(subPath)}
                className="capitalize transition-colors hover:text-[var(--color-accent-teal)]"
              >
                {part.replace(/^\d+[-_]?/, '').replace(/\.md$/i, '').replace(/[-_]/g, ' ')}
              </button>
            )}
          </span>
        );
      })}
    </nav>
  );
}

export function ArticleView({ doc, section, onEdit, onOpenWorkspaceSettings, currentBranch, prev, next, onNavigate }: ArticleViewProps) {
  const latestCommit: Commit | undefined = doc.history[0];
  const [shared, setShared] = useState(false);
  const favorite = useIsFavorite(doc.path);

  // Single source of truth: frontmatter > H1 > filename for title,
  // frontmatter.description > first paragraph for description.
  const parsed = parseDoc(doc.markdown, doc.path);
  const { title, description, body: bodyMarkdown } = parsed;

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setShared(true);
    setTimeout(() => setShared(false), 2000);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-12">
      <Breadcrumb section={section} path={doc.path} onNavigate={onNavigate} />

      {/* Meta row: version badge (left) + page actions (right) */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span
          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold"
          style={{ background: 'var(--color-accent-teal-bg)', color: 'var(--color-accent-teal)' }}
        >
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

      {/* Title — full width now that actions moved to the meta row */}
      <h1 className="mt-3 text-[26px] font-bold leading-tight tracking-tight sm:text-[32px] lg:text-[40px]" style={{ color: 'var(--color-text-primary)' }}>
        {title}
      </h1>

      {/* Page description */}
      {description && (
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed" style={{ color: 'var(--color-text-tertiary)' }}>
          {description}
        </p>
      )}

      {/* Article body */}
      <article className="mt-6">
        <MarkdownRenderer content={bodyMarkdown} />
      </article>

      {/* Feedback */}
      <FeedbackWidget path={doc.path} />
    </div>
  );
}
