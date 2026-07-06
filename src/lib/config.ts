/**
 * Application configuration constants.
 * Centralized configuration for environment-specific values.
 */

export const APP_CONFIG = {
  /** Application name for document.title and SEO. */
  appName: 'PSJ Docs Platform',

  /** Default locale when no preference is stored. */
  defaultLocale: 'en' as const,

  /** Supported locales. */
  supportedLocales: ['en', 'ja'] as const,

  /** Maximum number of recent documents to track. */
  maxRecents: 8,

  /** Debounce delay (ms) for MDX compilation in the editor. */
  mdxCompileDebounceMs: 120,

  /** Scroll offset (px) for heading anchors to account for sticky header. */
  scrollOffsetPx: 80,

  /** Sidebar default width in pixels. */
  sidebarDefaultWidth: 280,

  /** Sidebar minimum width in pixels. */
  sidebarMinWidth: 200,

  /** Sidebar maximum width in pixels. */
  sidebarMaxWidth: 480,
} as const;

/** Type-safe access to supported locales. */
export type SupportedLocale = typeof APP_CONFIG.supportedLocales[number];

/** LocalStorage key prefixes. */
export const STORAGE_KEYS = {
  locale: 'psj-locale',
  theme: 'psj-theme',
  lastPath: 'psj-last-path',
  edits: 'psj-edits',
  deletedPaths: 'psj-deleted',
  customNodes: 'psj-custom-nodes',
  folderIcons: 'psj-folder-icons',
  drafts: (path: string, locale: string) => `psj-draft-${locale}:${path}`,
  bannerDismissed: (id: string) => `psj-banner-${id}`,
} as const;
