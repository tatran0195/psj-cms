/**
 * Runtime asset registry — maps virtual asset paths to renderable sources.
 * In production this would be backed by the SQLite blobs table.
 */

const registry = new Map<string, string>();

/** Register a content-addressed asset blob at the given path. */
export function registerAsset(path: string, dataUri: string): void {
  registry.set(path, dataUri);
}

/** Remove a previously registered asset. */
export function unregisterAsset(path: string): void {
  registry.delete(path);
}

/** Resolve a markdown src to a renderable URL. Falls through untouched if unknown. */
export function resolveAssetSrc(src?: string): string {
  if (!src) return '';
  return registry.get(src) ?? src;
}

/** Extract /assets/... references from markdown/MDX content. */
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
