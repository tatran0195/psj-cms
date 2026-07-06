import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Check, Link2 } from 'lucide-react';
import { buildToc, useDomToc, jumpToHeading } from './TableOfContents';

interface InlineTocProps {
  content: string;
}

export function InlineToc({ content }: InlineTocProps) {
  // Real ids from the rendered DOM (rehype-slug); markdown parse as fallback
  const domItems = useDomToc(content);
  const fallbackItems = useMemo(() => buildToc(content), [content]);
  const items = domItems.length > 0 ? domItems : fallbackItems;
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState<string>('');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [readProgress, setReadProgress] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);

  // ScrollSpy — pick the last heading scrolled above the fold (robust)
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

  // Reading progress
  useEffect(() => {
    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setReadProgress(docHeight > 0 ? Math.min(100, (window.scrollY / docHeight) * 100) : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler, true);
    return () => document.removeEventListener('mousedown', handler, true);
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open]);

  const handleClick = useCallback((e: React.MouseEvent, id: string) => {
    e.preventDefault();
    if (jumpToHeading(id)) {
      setActiveId(id);
      setOpen(false);
    }
  }, []);

  const copyLink = useCallback(async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.pathname}#${id}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }, []);

  if (items.length === 0) return null;

  const activeLabel = items.find((i) => i.id === activeId)?.text || items[0]?.text || 'On this page';
  const circleSize = 16;
  const circleRadius = 6;
  const circumference = 2 * Math.PI * circleRadius;
  const progressOffset = circumference - (readProgress / 100) * circumference;

  return (
    <>
      {/* Fumadocs-style sticky mobile/tablet TOC — pinned under the topbar (hidden entirely when printing) */}
      <div
        data-inline-toc
        className="sticky top-[var(--topbar-height)] z-30 mb-6 border-y backdrop-blur-xl xl:hidden print:hidden"
        ref={panelRef}
        style={{
          borderColor: 'var(--color-border)',
          background: 'color-mix(in srgb, var(--color-bg) 94%, transparent)',
        }}
      >
        <button
          onClick={() => setOpen((o) => !o)}
          className="relative flex h-11 w-full items-center gap-3 overflow-hidden px-4 text-left transition-colors hover:bg-[var(--color-surface-elevated)]/40 sm:px-6 lg:px-10"
          aria-expanded={open}
          aria-controls="inline-toc-panel"
        >
          {/* circular read progress */}
          <span className="relative flex h-4 w-4 shrink-0 items-center justify-center" aria-hidden>
            <svg className="h-4 w-4 -rotate-90" viewBox={`0 0 ${circleSize} ${circleSize}`}>
              <circle
                cx={circleSize / 2}
                cy={circleSize / 2}
                r={circleRadius}
                fill="none"
                stroke="var(--color-border-strong)"
                strokeWidth="1.5"
              />
              <motion.circle
                cx={circleSize / 2}
                cy={circleSize / 2}
                r={circleRadius}
                fill="none"
                stroke="var(--color-accent-teal)"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                animate={{ strokeDashoffset: progressOffset }}
                transition={{ duration: 0.15 }}
              />
            </svg>
          </span>

          <span className="min-w-0 flex-1 truncate text-[14px] font-medium" style={{ color: open ? 'var(--color-text-primary)' : 'var(--color-text-secondary)' }}>
            {activeLabel}
          </span>
          <ChevronDown
            className="h-4 w-4 shrink-0 transition-transform duration-200"
            style={{
              color: 'var(--color-text-tertiary)',
              transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
            }}
          />

          {/* Thin progress strip along the bottom edge */}
          <motion.div
            className="absolute bottom-0 left-0 h-0.5"
            style={{ background: 'linear-gradient(90deg, var(--color-accent-teal), var(--color-accent-blue))' }}
            animate={{ width: `${readProgress}%` }}
            transition={{ duration: 0.1 }}
          />
        </button>

        {/* Dropdown panel */}
        <AnimatePresence>
          {open && (
            <motion.div
              id="inline-toc-panel"
              role="navigation"
              aria-label="Table of contents"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="absolute left-0 right-0 z-20 overflow-hidden border-b shadow-xl"
              style={{
                borderColor: 'var(--color-border)',
                background: 'var(--color-bg)',
              }}
            >
              <div className="max-h-[60vh] overflow-y-auto px-4 py-3 sm:px-6 lg:px-10">
                <div className="relative py-1">
                  {/* Fumadocs-like tree rail */}
                  <div
                    className="absolute bottom-1 left-[9px] top-1 w-px"
                    style={{ background: 'var(--color-border)' }}
                    aria-hidden
                  />
                  {items.map((item) => {
                    const isActive = activeId === item.id;
                    const isH3 = item.level === 3;

                    return (
                      <div
                        key={item.id}
                        className="relative group"
                        onMouseEnter={() => setHoveredId(item.id)}
                        onMouseLeave={() => setHoveredId(null)}
                      >
                        <a
                          href={`#${item.id}`}
                          onClick={(e) => handleClick(e, item.id)}
                          className={cn(
                            'relative flex items-center justify-between py-[7px] pr-2 text-[14px] transition-colors duration-150',
                            isH3 ? 'pl-[42px]' : 'pl-[26px]',
                            !isActive && 'hover:text-[var(--color-text-primary)]'
                          )}
                          style={{
                            color: isActive ? 'var(--color-accent-teal)' : 'var(--color-text-secondary)',
                            fontWeight: isActive ? 500 : 400,
                          }}
                        >
                          {/* active dot and connector */}
                          <span
                            className="absolute left-[5px] top-1/2 h-2 w-2 -translate-y-1/2 rounded-full border"
                            style={{
                              background: isActive ? 'var(--color-accent-teal)' : 'var(--color-bg)',
                              borderColor: isActive ? 'var(--color-accent-teal)' : 'var(--color-border-strong)',
                            }}
                            aria-hidden
                          />
                          {isH3 && (
                            <span
                              className="absolute left-[9px] top-1/2 h-px w-[22px]"
                              style={{ background: 'var(--color-border)' }}
                              aria-hidden
                            />
                          )}
                          <span className="truncate">{item.text}</span>
                          {(hoveredId === item.id || isActive) && (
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
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}

function cn(...classes: (string | boolean | undefined | null)[]) {
  return classes.filter(Boolean).join(' ');
}
