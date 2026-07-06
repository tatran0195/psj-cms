import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import { Check, Link2 } from 'lucide-react';

export interface TocItem {
  id: string;
  text: string;
  level: number;
}

interface TableOfContentsProps {
  content: string;
}

// ─── Markdown-based fallback parser (used until the DOM has rendered) ───────

export function buildToc(content: string): TocItem[] {
  const lines = content.split('\n');
  const items: TocItem[] = [];
  let inCodeBlock = false;
  for (const line of lines) {
    if (/^```/.test(line.trim())) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;
    const m = /^(#{2,3})\s+(.*)/.exec(line);
    if (m) {
      const level = m[1].length;
      const raw = m[2].replace(/[`*_]/g, '').trim();
      items.push({ id: slugify(raw), text: raw, level });
    }
  }
  return items;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function cn(...classes: (string | boolean | undefined | null)[]) {
  return classes.filter(Boolean).join(' ');
}

// ─── Real TOC: extract headings + actual ids from the rendered article DOM ──
// MDX compiles asynchronously, so we watch the article subtree and re-collect
// whenever it changes. Ids come straight from rehype-slug — guaranteed match.

export function useDomToc(contentKey: string): TocItem[] {
  const [items, setItems] = useState<TocItem[]>([]);
  const lastSignature = useRef('');

  useEffect(() => {
    let raf = 0;

    const collect = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const els = Array.from(
          document.querySelectorAll<HTMLElement>('article h2[id], article h3[id]')
        );
        const next: TocItem[] = els.map((el) => ({
          id: el.id,
          text: (el.textContent || '').trim(),
          level: el.tagName === 'H2' ? 2 : 3,
        }));
        // Only update state when the heading set actually changed
        const signature = next.map((i) => `${i.level}:${i.id}`).join('|');
        if (signature !== lastSignature.current) {
          lastSignature.current = signature;
          setItems(next);
        }
      });
    };

    collect();

    // Observe the <main> content region only — not document.body — so portaled
    // tooltips / toasts / modals don't trigger needless re-collections.
    const target = document.querySelector('main') ?? document.body;
    const observer = new MutationObserver(collect);
    observer.observe(target, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [contentKey]);

  return items;
}

// ─── Shared jump-to-section ──────────────────────────────────────────────────
// Fully manual scroll calculation — does NOT rely on scrollIntoView, which
// can silently no-op inside sandboxed/embedded preview environments where
// the "real" scrolling element isn't always window/documentElement.
// Instead we walk up the DOM to find whichever ancestor is actually
// scrollable and animate its scrollTop directly with a rAF easing loop,
// so behavior is 100% deterministic across browsers and containers.

function getTopbarOffset(): number {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--topbar-height');
  const n = parseInt(raw, 10);
  return (Number.isFinite(n) ? n : 56) + 24;
}

function isScrollable(el: Element): boolean {
  const style = getComputedStyle(el);
  const overflowY = style.overflowY;
  return (
    (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') &&
    el.scrollHeight > el.clientHeight + 1
  );
}

/** Find the nearest ancestor that actually scrolls, or null to signal window scrolling. */
function findScrollParent(el: HTMLElement): HTMLElement | null {
  let node: HTMLElement | null = el.parentElement;
  while (node && node !== document.body) {
    if (isScrollable(node)) return node;
    node = node.parentElement;
  }
  return null; // signals "use window/document scrolling element"
}

function animateScrollTo(getPos: () => number, setPos: (v: number) => void, target: number, duration = 450) {
  const start = getPos();
  const delta = target - start;
  if (Math.abs(delta) < 1) {
    setPos(target);
    return;
  }
  const startTime = performance.now();
  const easeInOutQuad = (t: number) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t);

  function step(now: number) {
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / duration);
    setPos(start + delta * easeInOutQuad(progress));
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

export function jumpToHeading(id: string): boolean {
  const el = document.getElementById(id);
  if (!el) return false;

  const offset = getTopbarOffset();
  const scrollParent = findScrollParent(el);

  if (scrollParent) {
    // Nested scrollable container (e.g. an inner reading pane)
    const parentRect = scrollParent.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    const target = scrollParent.scrollTop + (elRect.top - parentRect.top) - offset;
    animateScrollTo(
      () => scrollParent.scrollTop,
      (v) => { scrollParent.scrollTop = v; },
      Math.max(0, target)
    );
  } else {
    // Default: the window/document itself scrolls
    const target = el.getBoundingClientRect().top + window.scrollY - offset;
    animateScrollTo(
      () => window.scrollY,
      (v) => window.scrollTo(0, v),
      Math.max(0, target)
    );
  }

  // Shareable deep link — replaceState can throw in sandboxed/srcdoc iframes
  try {
    history.replaceState(null, '', `#${id}`);
  } catch {
    /* ignore — scrolling already happened */
  }
  return true;
}

// ─── Component ───────────────────────────────────────────────────────────────

export function TableOfContents({ content }: TableOfContentsProps) {
  // Real ids from the rendered DOM; markdown parse as first-paint fallback
  const domItems = useDomToc(content);
  const fallbackItems = useMemo(() => buildToc(content), [content]);
  const items = domItems.length > 0 ? domItems : fallbackItems;

  const [activeId, setActiveId] = useState<string>('');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [thumb, setThumb] = useState<{ top: number; height: number } | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Map<string, HTMLAnchorElement>>(new Map());

  // Default to the first heading so the indicator is always visible
  useEffect(() => {
    if (items.length > 0 && !items.some((i) => i.id === activeId)) {
      setActiveId(items[0].id);
    }
  }, [items, activeId]);

  // ScrollSpy — pick the last heading scrolled above the fold
  useEffect(() => {
    if (items.length === 0) return;

    const onScroll = () => {
      const headings = items
        .map((item) => document.getElementById(item.id))
        .filter((el): el is HTMLElement => el !== null);
      if (headings.length === 0) return;
      const offset = 120;
      let current = headings[0].id;
      for (const el of headings) {
        if (el.getBoundingClientRect().top <= offset) current = el.id;
        else break;
      }
      setActiveId(current);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [items]);

  // Honor an incoming #hash deep link once headings exist in the DOM
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (hash && items.some((i) => i.id === hash)) {
      // Delay so layout settles before jumping
      const t = setTimeout(() => jumpToHeading(hash), 100);
      return () => clearTimeout(t);
    }
  }, [items]);

  // Measure the active link's real position for the indicator thumb
  useEffect(() => {
    const el = itemRefs.current.get(activeId);
    const list = listRef.current;
    if (el && list) {
      const listRect = list.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      setThumb({ top: elRect.top - listRect.top, height: elRect.height });
    }
  }, [activeId, items]);

  const handleClick = useCallback((e: React.MouseEvent, id: string) => {
    e.preventDefault();
    if (jumpToHeading(id)) setActiveId(id);
  }, []);

  const copyLink = useCallback(async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}${window.location.pathname}#${id}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }, []);

  if (items.length === 0) return null;

  return (
    <div className="space-y-1">
      <h4
        className="mb-3 text-[11px] font-bold uppercase tracking-widest"
        style={{ color: 'var(--color-text-tertiary)' }}
      >
        On This Page
      </h4>

      <div ref={listRef} className="relative">
        {/* Rail line */}
        <div
          className="absolute bottom-1 left-0 top-1 w-px"
          style={{ background: 'var(--color-border)' }}
        />

        {/* Measured active indicator thumb */}
        {thumb && (
          <motion.div
            className="absolute left-0 w-0.5 rounded-full"
            style={{ background: 'var(--color-accent-teal)' }}
            animate={{ top: thumb.top + 4, height: thumb.height - 8 }}
            transition={{ type: 'spring', stiffness: 380, damping: 34 }}
          />
        )}

        {/* TOC items */}
        {items.map((item) => {
          const isActive = activeId === item.id;
          const isHovered = hoveredId === item.id;
          const isH3 = item.level === 3;

          return (
            <div
              key={item.id}
              className="relative"
              onMouseEnter={() => setHoveredId(item.id)}
              onMouseLeave={() => setHoveredId(null)}
            >
              <a
                ref={(el) => {
                  if (el) itemRefs.current.set(item.id, el);
                  else itemRefs.current.delete(item.id);
                }}
                href={`#${item.id}`}
                onClick={(e) => handleClick(e, item.id)}
                className={cn(
                  'flex items-center justify-between gap-1 rounded-r-md py-[5px] pr-1 text-[12.5px] transition-colors duration-150',
                  isH3 ? 'pl-7' : 'pl-3.5',
                  !isActive && 'hover:bg-[var(--color-surface-elevated)]'
                )}
                style={{
                  color: isActive
                    ? 'var(--color-accent-teal)'
                    : isHovered
                      ? 'var(--color-text-primary)'
                      : 'var(--color-text-tertiary)',
                  fontWeight: isActive ? 500 : 400,
                }}
              >
                <span className="truncate">{item.text}</span>

                {(isHovered || copiedId === item.id) && (
                  <button
                    onClick={(e) => copyLink(item.id, e)}
                    className="shrink-0 rounded p-0.5 transition-colors hover:bg-[var(--color-surface)]"
                    style={{ color: 'var(--color-text-tertiary)' }}
                    aria-label={`Copy link to ${item.text}`}
                  >
                    {copiedId === item.id ? (
                      <Check className="h-3 w-3 text-emerald-500" />
                    ) : (
                      <Link2 className="h-3 w-3" />
                    )}
                  </button>
                )}
              </a>
            </div>
          );
        })}
      </div>
    </div>
  );
}
