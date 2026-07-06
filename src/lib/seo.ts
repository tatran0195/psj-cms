// ─── SEO head manager ────────────────────────────────────────────────────────
// SPA equivalent of React Router v7 `meta()` exports. Keeps document.title,
// meta description, Open Graph, and Twitter card tags in sync with the
// active document. In the SSR build these same values feed the meta() export.

import { useEffect } from 'react';

export interface SeoMeta {
  title: string;
  description?: string | null;
  /** e.g. 'article' for docs pages, 'website' for landings. */
  type?: 'article' | 'website';
  /** Canonical-ish path for og:url (SPA: virtual doc path). */
  path?: string;
  siteName?: string;
}

const SITE_NAME = 'PSJ Docs Platform';

function upsertMeta(attr: 'name' | 'property', key: string, content: string | null | undefined) {
  const selector = `meta[${attr}="${key}"]`;
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!content) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function applySeo(meta: SeoMeta) {
  const fullTitle = meta.title ? `${meta.title} — ${meta.siteName ?? SITE_NAME}` : (meta.siteName ?? SITE_NAME);
  document.title = fullTitle;

  const desc = meta.description?.slice(0, 160) ?? null;

  upsertMeta('name', 'description', desc);
  upsertMeta('property', 'og:title', fullTitle);
  upsertMeta('property', 'og:description', desc);
  upsertMeta('property', 'og:type', meta.type ?? 'article');
  upsertMeta('property', 'og:site_name', meta.siteName ?? SITE_NAME);
  upsertMeta('property', 'og:url', meta.path ? `${window.location.origin}/${meta.path}` : window.location.href);
  upsertMeta('name', 'twitter:card', 'summary');
  upsertMeta('name', 'twitter:title', fullTitle);
  upsertMeta('name', 'twitter:description', desc);
}

/** Hook: keep the document head in sync with the active page. */
export function useSeo(meta: SeoMeta) {
  useEffect(() => {
    applySeo(meta);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meta.title, meta.description, meta.type, meta.path]);
}
