/**
 * Core utilities — pure, framework-agnostic helper functions.
 * These functions have no side effects and no external dependencies.
 */

/**
 * GitHub-compatible slug generation.
 * Matches the behavior of github-slugger for consistent heading anchors.
 */
export function githubSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Generate a filename slug from a display name.
 * Adds .md extension if not present.
 */
export function filenameSlug(name: string): string {
  const slug = githubSlug(name);
  if (/\.[a-z0-9]+$/i.test(slug)) return slug;
  return `${slug}.md`;
}

/**
 * Generate a folder slug from a display name.
 */
export function folderSlug(name: string): string {
  return githubSlug(name);
}

/**
 * Extract /assets/... references from markdown/MDX content.
 * Used to determine which assets are referenced by the current document.
 */
export function extractAssetRefs(markdown: string): string[] {
  const refs = new Set<string>();

  // Markdown images/videos: ![alt](/assets/file.png)
  for (const match of markdown.matchAll(/!\[[^\]]*\]\((\/assets\/[^)\s]+)\)/g)) {
    refs.add(match[1]);
  }

  // MDX/HTML src props: <img src="/assets/x" /> or <Video src="/assets/x" />
  for (const match of markdown.matchAll(/\bsrc=["'](\/assets\/[^"']+)["']/g)) {
    refs.add(match[1]);
  }

  // Plain links to assets: [download](/assets/file.pdf)
  for (const match of markdown.matchAll(/\[[^\]]*\]\((\/assets\/[^)\s]+)\)/g)) {
    refs.add(match[1]);
  }

  return Array.from(refs);
}
