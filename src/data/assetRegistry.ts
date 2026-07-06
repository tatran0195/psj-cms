// Runtime asset registry — maps virtual asset paths (e.g. /assets/demo.mp4)
// to renderable sources (base64 data URIs from the SQLite blobs table).
// In production this resolution happens in a React Router loader.

const registry = new Map<string, string>();

export function registerAsset(path: string, dataUri: string) {
  registry.set(path, dataUri);
}

export function unregisterAsset(path: string) {
  registry.delete(path);
}

/** Resolve a markdown src to a renderable URL. Falls through untouched if unknown. */
export function resolveAssetSrc(src?: string): string {
  if (!src) return '';
  return registry.get(src) ?? src;
}
