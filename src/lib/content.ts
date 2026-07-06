// ─── Content pipeline ────────────────────────────────────────────────────────
// Single source of truth for everything derived from a document's markdown.
// Every consumer (article views, SEO, editor preview, TOC, search, sidebar)
// goes through parseDoc() instead of scraping with local regexes.
//
// Resolution order (Fumadocs/Docusaurus convention):
//   title:       frontmatter.title  →  first H1  →  humanized filename
//   description: frontmatter.description  →  first plain paragraph
//   body:        markdown minus frontmatter minus leading H1

import { parseFrontmatter, type Frontmatter } from './frontmatter';
import { githubSlug } from '../utils/slugify';

export interface ParsedDoc {
  /** Frontmatter metadata (may be empty). */
  frontmatter: Frontmatter;
  /** Resolved display title. */
  title: string;
  /** Resolved description (frontmatter > first paragraph), plain text. */
  description: string | null;
  /** Renderable body: frontmatter and leading H1 stripped. */
  body: string;
  /** Body including the H1 (for editors that want the full document sans frontmatter). */
  bodyWithTitle: string;
  /** Word count + reading time. */
  stats: { words: number; readingTime: string };
  /** URL-safe slug of the title. */
  slug: string;
  /** True when the document explicitly declares draft: true. */
  isDraft: boolean;
  /** Tags from frontmatter. */
  tags: string[];
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function humanizeFilename(path: string): string {
  const last = path.split('/').filter(Boolean).pop() || 'Untitled';
  return last
    .replace(/^\d+[-_]?/, '')
    .replace(/\.mdx?$/i, '')
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function stripInlineMarkdown(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/~~([^~]+)~~/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/** First plain paragraph — skips headings, fences, lists, quotes, tables, JSX, images. */
function firstParagraph(body: string): string | null {
  let inFence = false;
  for (const block of body.split(/\n{2,}/)) {
    const line = block.trim();
    if (!line) continue;
    if (line.startsWith('```')) { inFence = !inFence; continue; }
    if (inFence) continue;
    if (/^(#|```|>|[-*+]\s|\d+\.\s|<|\||!\[|---)/.test(line)) continue;
    return stripInlineMarkdown(line);
  }
  return null;
}

function computeStats(body: string) {
  const text = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#>*_`|[\]()-]/g, ' ');
  const words = text.split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 200));
  return { words, readingTime: `${minutes} min read` };
}

// ── Main entry (memoized — markdown strings are stable per revision) ────────

const cache = new Map<string, ParsedDoc>();
const MAX_CACHE = 100;

export function parseDoc(markdown: string, path = ''): ParsedDoc {
  const key = `${path}\u0000${markdown}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const { data: frontmatter, body: afterFm } = parseFrontmatter(markdown);

  const h1Match = afterFm.match(/^#\s+(.*)/m);
  const title =
    (typeof frontmatter.title === 'string' && frontmatter.title) ||
    h1Match?.[1]?.trim() ||
    humanizeFilename(path);

  const body = afterFm.replace(/^#\s+.*\n+/, '');

  const description =
    (typeof frontmatter.description === 'string' && frontmatter.description) ||
    firstParagraph(body);

  const parsed: ParsedDoc = {
    frontmatter,
    title,
    description,
    body,
    bodyWithTitle: afterFm,
    stats: computeStats(body),
    slug: githubSlug(title),
    isDraft: frontmatter.draft === true,
    tags: Array.isArray(frontmatter.tags) ? frontmatter.tags : [],
  };

  if (cache.size >= MAX_CACHE) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, parsed);
  return parsed;
}
