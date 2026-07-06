import React, { useState, useEffect, useRef } from 'react';
import * as runtime from 'react/jsx-runtime';
import { evaluate } from '@mdx-js/mdx';
import remarkGfm from 'remark-gfm';
import remarkDirective from 'remark-directive';
import rehypeSlug from 'rehype-slug';
import { remarkGithubCallouts, remarkAdmonitions } from '../../lib/remarkCallouts';
import { AlertTriangle } from 'lucide-react';
import { CodeBlock } from './CodeBlock';
import { Callout } from './Callout';
import { Tabs, TabItem } from './Tabs';
import { Steps, Step } from './Steps';
import { Accordion, Accordions, AccordionItem } from './Accordion';
import { Badge } from './Badge';
import { Card, CardGrid } from './Card';
import { CodeTabs, CodeBlockTabs, CodeTab } from './CodeTabs';
import { VideoEmbed, isVideoUrl } from './VideoEmbed';
import { Files, Folder, File } from './Files';
import { TypeTable } from './TypeTable';
import { Banner } from './Banner';
import { resolveAssetSrc } from '../../shared/data/assetRegistry';
import { jumpToHeading } from './TableOfContents';
import { ImageZoom } from '../ui/ImageZoom';

// ─── Types ─────────────────────────────────────────────────────────────────

type MDXContentComponent = React.ComponentType<{ components?: Record<string, unknown> }>;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyProps = any;

// ─── MDX Components Registry ───────────────────────────────────────────────
// Lowercase keys override HTML elements produced from markdown.
// Capitalized keys are provided to MDX scope, so authors can write
// <Callout>, <Tabs>, <Steps> ... directly inside documents.

export const mdxComponents: Record<string, unknown> = {
  // ── Headings (rehype-slug provides ids for TOC anchors) ────────────────
  h1: ({ children, id }: AnyProps) => (
    <h1 id={id} className="mb-4 mt-2 scroll-mt-20 text-[30px] font-bold tracking-tight" style={{ color: 'var(--color-text-primary)' }}>{children}</h1>
  ),
  h2: ({ children, id }: AnyProps) => (
    <h2 id={id} className="group/h mb-3 mt-8 scroll-mt-24 border-b pb-2 text-[22px] font-bold tracking-tight" style={{ color: 'var(--color-text-primary)', borderColor: 'var(--color-border)' }}>
      {children}
      {id && (
        <a
          href={`#${id}`}
          onClick={(e) => { e.preventDefault(); jumpToHeading(id); }}
          className="ml-2 opacity-0 transition-opacity group-hover/h:opacity-100"
          style={{ color: 'var(--color-accent-teal)' }}
          aria-label="Link to this section"
        >
          #
        </a>
      )}
    </h2>
  ),
  h3: ({ children, id }: AnyProps) => (
    <h3 id={id} className="group/h mb-2 mt-6 scroll-mt-24 text-[18px] font-semibold tracking-tight" style={{ color: 'var(--color-text-primary)' }}>
      {children}
      {id && (
        <a
          href={`#${id}`}
          onClick={(e) => { e.preventDefault(); jumpToHeading(id); }}
          className="ml-2 opacity-0 transition-opacity group-hover/h:opacity-100"
          style={{ color: 'var(--color-accent-teal)' }}
          aria-label="Link to this section"
        >
          #
        </a>
      )}
    </h3>
  ),
  h4: ({ children, id }: AnyProps) => (
    <h4 id={id} className="mb-2 mt-4 text-[15px] font-semibold" style={{ color: 'var(--color-text-primary)' }}>{children}</h4>
  ),

  // ── Text ────────────────────────────────────────────────────────────────
  p: ({ children }: AnyProps) => (
    <p className="my-4 text-[14.5px] leading-[1.75]" style={{ color: 'var(--color-text-secondary)' }}>{children}</p>
  ),
  strong: ({ children }: AnyProps) => (
    <strong className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>{children}</strong>
  ),
  em: ({ children }: AnyProps) => <em className="italic">{children}</em>,
  del: ({ children }: AnyProps) => <del className="line-through opacity-60">{children}</del>,

  // ── Links ───────────────────────────────────────────────────────────────
  a: ({ children, href }: AnyProps) => {
    const isExternal = typeof href === 'string' && href.startsWith('http');
    const isAnchor = typeof href === 'string' && href.startsWith('#');
    return (
      <a
        href={href}
        className="font-medium underline decoration-dotted underline-offset-2 transition-colors hover:opacity-80"
        style={{ color: 'var(--color-accent-teal)' }}
        {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        {...(isAnchor
          ? {
              onClick: (e: React.MouseEvent) => {
                e.preventDefault();
                jumpToHeading(href.slice(1));
              },
            }
          : {})}
      >
        {children}
      </a>
    );
  },

  // ── Lists ───────────────────────────────────────────────────────────────
  ul: ({ children }: AnyProps) => (
    <ul className="my-4 ml-5 list-disc space-y-1.5 text-[14.5px] leading-[1.7]" style={{ color: 'var(--color-text-secondary)' }}>{children}</ul>
  ),
  ol: ({ children }: AnyProps) => (
    <ol className="my-4 ml-5 list-decimal space-y-1.5 text-[14.5px] leading-[1.7]" style={{ color: 'var(--color-text-secondary)' }}>{children}</ol>
  ),
  li: ({ children }: AnyProps) => <li className="pl-1">{children}</li>,

  // ── Code ────────────────────────────────────────────────────────────────
  // MDX emits <pre><code className="language-x">...</code></pre> for fences.
  pre: ({ children }: AnyProps) => {
    if (React.isValidElement(children)) {
      const props = children.props as { className?: string; children?: React.ReactNode };
      const match = /language-(\w+)/.exec(props.className || '');
      const code = String(props.children ?? '').replace(/\n$/, '');
      return <CodeBlock language={match?.[1]} code={code} />;
    }
    return <pre>{children}</pre>;
  },
  code: ({ children }: AnyProps) => (
    <code
      className="rounded px-1.5 py-0.5 font-mono text-[0.85em]"
      style={{ background: 'var(--color-surface-elevated)', color: 'var(--color-accent-teal)' }}
    >
      {children}
    </code>
  ),

  // ── Blockquote — plain quotes only; admonitions are transformed to
  //    <Callout> at the AST level by remarkGithubCallouts / remarkAdmonitions
  blockquote: ({ children }: AnyProps) => (
    <blockquote className="my-4 border-l-2 pl-4 text-[14px] italic" style={{ borderColor: 'var(--color-border-strong)', color: 'var(--color-text-tertiary)' }}>
      {children}
    </blockquote>
  ),

  // ── Tables ──────────────────────────────────────────────────────────────
  table: ({ children }: AnyProps) => (
    <div className="my-5 overflow-x-auto rounded-lg border" style={{ borderColor: 'var(--color-border)' }}>
      <table className="w-full border-collapse text-left text-[13px]">{children}</table>
    </div>
  ),
  thead: ({ children }: AnyProps) => <thead style={{ background: 'var(--color-surface-elevated)' }}>{children}</thead>,
  th: ({ children }: AnyProps) => (
    <th className="border-b px-3 py-2.5 font-semibold" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }}>{children}</th>
  ),
  td: ({ children }: AnyProps) => (
    <td className="border-b px-3 py-2" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-secondary)' }}>{children}</td>
  ),
  tr: ({ children }: AnyProps) => <tr className="transition-colors hover:bg-[var(--color-surface-elevated)]/50">{children}</tr>,

  // ── Misc ────────────────────────────────────────────────────────────────
  hr: () => <hr className="my-8 border-0 border-t" style={{ borderColor: 'var(--color-border)' }} />,
  img: ({ src, alt }: AnyProps) => {
    const resolved = resolveAssetSrc(typeof src === 'string' ? src : '');
    // ![title](youtube/vimeo/.mp4 url) renders an embedded video player.
    // Check both original path (extension match) and resolved (data:video/ match).
    if (isVideoUrl(resolved) || (typeof src === 'string' && isVideoUrl(src))) {
      return <VideoEmbed src={resolved} title={alt} />;
    }
    return (
      <figure className="my-6">
        <ImageZoom src={resolved} alt={alt} />
        {alt && (
          <figcaption className="mt-2 text-center text-[12px]" style={{ color: 'var(--color-text-tertiary)' }}>
            {alt}
          </figcaption>
        )}
      </figure>
    );
  },

  // ── Custom components available in MDX scope ────────────────────────────
  Callout,
  Tabs,
  TabItem,
  Steps,
  Step,
  Accordion,
  AccordionItem,
  Badge,
  Card,
  CardGrid,
  CodeTabs,
  CodeBlockTabs,
  CodeTab,
  codeblocktabs: CodeBlockTabs,
  codetab: CodeTab,
  Video: VideoEmbed,
  VideoEmbed,
  Youtube: VideoEmbed,
  Vimeo: VideoEmbed,
  // Fumadocs-ui parity components
  Files,
  Folder,
  File,
  TypeTable,
  Banner,
  // fumadocs-ui aliases (Accordions / Tab naming)
  Accordions,
  Tab: TabItem,
};

// ─── Bulletproof component scope ────────────────────────────────────────────
// The MDX compiler resolves capitalized JSX tags against the merged components
// object; any name it can't find throws _missingMdxReference and kills the
// whole render. In a CMS where authors type arbitrary MDX that is
// unacceptable — so before each compile we scan the source for every
// capitalized tag and guarantee it resolves: known names map to the real
// registry entry, unknown names render a visible inline placeholder instead
// of crashing the document.

function UnknownComponent({ name, children }: { name: string; children?: React.ReactNode }) {
  return (
    <div
      className="my-3 rounded-md border border-dashed px-3 py-2 text-[12.5px]"
      style={{ borderColor: 'rgba(245,158,11,0.4)', background: 'rgba(245,158,11,0.06)', color: 'var(--color-text-secondary)' }}
      role="note"
    >
      <span className="font-mono font-semibold" style={{ color: '#fbbf24' }}>&lt;{name}&gt;</span>{' '}
      is not a registered component.
      {children != null && <div className="mt-1.5">{children}</div>}
    </div>
  );
}

// Matches every capitalized tag reference, including:
//  - normal / self-closing tags:       <CardGrid …>  <File />
//  - member expressions:               <Foo.Bar>
//  - incomplete tags mid-typing:       "<CardGri" at end of the source
const JSX_TAG_PATTERN = /<([A-Z][A-Za-z0-9]*(?:\.[A-Za-z0-9]+)*)/g;

/**
 * Fallback factory: a callable component that ALSO supports nested member
 * access (<Foo.Bar>) by lazily returning further fallbacks from property
 * reads — so no lookup path can ever produce `undefined`.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function makeUnknown(name: string): any {
  const Comp = (props: { children?: React.ReactNode }) => (
    <UnknownComponent name={name}>{props.children}</UnknownComponent>
  );
  Comp.displayName = `Unknown(${name})`;
  return new Proxy(Comp, {
    get(target, prop, receiver) {
      if (Reflect.has(target, prop)) return Reflect.get(target, prop, receiver);
      // Only fabricate for capitalized string props (component-like access);
      // React's internal symbol/lowercase probes must stay undefined.
      if (typeof prop === 'string' && /^[A-Z]/.test(prop)) {
        return makeUnknown(`${name}.${prop}`);
      }
      return undefined;
    },
  });
}

/** Build a per-document scope where every capitalized tag is guaranteed to resolve. */
function buildScopedComponents(source: string): Record<string, unknown> {
  const scoped: Record<string, unknown> = { ...mdxComponents };
  for (const match of source.matchAll(JSX_TAG_PATTERN)) {
    // For dotted tags (<Foo.Bar>) we only need the root object; the proxy
    // fallback fabricates the member component on access.
    const root = match[1].split('.')[0];
    if (!(root in scoped)) {
      scoped[root] = makeUnknown(root);
    }
  }
  return scoped;
}

// ─── Runtime MDX compilation hook ──────────────────────────────────────────
// Compiles the MDX source in the browser via @mdx-js/mdx `evaluate`.
// Keeps the last successful render while typing (editor live preview) and
// exposes compile errors without crashing the tree.

function useMdx(content: string) {
  const [compiled, setCompiled] = useState<{
    Component: MDXContentComponent;
    scope: Record<string, unknown>;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  // First compile of this mount runs immediately (no skeleton flash on
  // navigation); later edits debounce so typing doesn't spam the compiler.
  const hasCompiled = useRef(false);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      try {
        // Every capitalized tag in this document resolves — real or fallback
        const scope = buildScopedComponents(content);

        const mod = await evaluate(content, {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          ...(runtime as any),
          // Provider channel — compiled code consults this for JSX identifiers
          useMDXComponents: () => scope,
          remarkPlugins: [
            remarkGfm,
            remarkGithubCallouts,   // > [!NOTE] blockquote alerts → <Callout>
            remarkDirective,        // parse :::tip container syntax
            remarkAdmonitions,      // :::tip directives → <Callout>
          ],
          rehypePlugins: [rehypeSlug],
        });
        if (!cancelled) {
          setCompiled({ Component: mod.default as MDXContentComponent, scope });
          setError(null);
          hasCompiled.current = true;
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
        }
      }
    };

    if (!hasCompiled.current) {
      run(); // immediate on first paint
      return () => { cancelled = true; };
    }

    const timer = setTimeout(run, 120); // debounce subsequent edits
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [content]);

  return { compiled, error };
}

// ─── Error boundary so a bad MDX render never crashes the app ──────────────

class MdxErrorBoundary extends React.Component<
  { children: React.ReactNode; resetKey: string },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode; resetKey: string }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, message: '' });
    }
  }

  render() {
    if (this.state.hasError) {
      return <MdxError message={this.state.message} />;
    }
    return this.props.children;
  }
}

function MdxError({ message }: { message: string }) {
  return (
    <div
      className="my-4 flex items-start gap-2.5 rounded-lg border p-3.5 text-[13px] leading-relaxed"
      style={{ borderColor: 'rgba(245,158,11,0.35)', background: 'rgba(245,158,11,0.08)', color: 'var(--color-text-secondary)' }}
      role="alert"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" style={{ color: '#f59e0b' }} />
      <div>
        <p className="font-semibold" style={{ color: '#fbbf24' }}>MDX render error</p>
        <p className="mt-0.5 font-mono text-[11.5px] opacity-80">{message}</p>
      </div>
    </div>
  );
}

// ─── Renderer ──────────────────────────────────────────────────────────────

interface MdxRendererProps {
  content: string;
}

export function MdxRenderer({ content }: MdxRendererProps) {
  const { compiled, error } = useMdx(content);

  return (
    <div className="max-w-none">
      {/* Compile error banner — last good render is kept below while editing */}
      {error && <MdxError message={error} />}

      {compiled ? (
        <MdxErrorBoundary resetKey={content}>
          {/* Same scope object the compile was bound to — both channels agree */}
          <compiled.Component components={compiled.scope} />
        </MdxErrorBoundary>
      ) : !error ? (
        /* First-compile skeleton */
        <div className="animate-pulse space-y-3 py-2" aria-hidden>
          <div className="h-4 w-3/4 rounded" style={{ background: 'var(--color-surface-elevated)' }} />
          <div className="h-4 w-full rounded" style={{ background: 'var(--color-surface-elevated)' }} />
          <div className="h-4 w-5/6 rounded" style={{ background: 'var(--color-surface-elevated)' }} />
          <div className="h-24 w-full rounded-lg" style={{ background: 'var(--color-surface-elevated)' }} />
        </div>
      ) : null}
    </div>
  );
}
