/**
 * GitHub-style slug generation.
 * Matches the behavior of github-slugger for consistent heading anchors.
 */
export function githubSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    // Replace special characters with hyphens
    .replace(/[^\w\s-]/g, '')
    // Replace spaces and multiple hyphens with single hyphen
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    // Remove leading/trailing hyphens
    .replace(/^-+|-+$/g, '');
}

/**
 * Generate a filename slug from a display name.
 * Adds .md extension if not present.
 */
export function filenameSlug(name: string): string {
  const slug = githubSlug(name);
  // Don't add extension if already has one
  if (/\.[a-z0-9]+$/i.test(slug)) return slug;
  return `${slug}.md`;
}

/**
 * Generate a folder slug from a display name.
 */
export function folderSlug(name: string): string {
  return githubSlug(name);
}
