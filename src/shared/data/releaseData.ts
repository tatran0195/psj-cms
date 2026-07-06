// Release milestone data — simulates SQLite-backed changelog records.
import type { ReleaseNoteMilestone } from '../types';

export const releaseMilestones: ReleaseNoteMilestone[] = [
  {
    version: 'v2.1.0',
    date: '2025-03-14T10:00:00Z',
    author: 'dev@psj.io',
    categories: {
      features: [
        'Instant SQLite FTS5 search overlay with K shortcut',
        'Split-screen live markdown CMS editor with dual-pane scroll sync',
        'Git-like diff & version comparison viewer (unified + split)',
      ],
      fixes: [
        'Fixed asset thumbnails not rendering in offline release builds',
        'Resolved branch switcher losing active document selection',
      ],
      performance: [
        'Reduced initial hydration payload by 38% via delta-aware code splitting',
        'Sidebar tree filtering now runs in under 2ms for 10k nodes',
      ],
      security: [
        'SHA-256 garbage collection now scrubs orphan blobs on every publish',
        'Stripped internal draft histories from client release packages',
      ],
    },
  },
  {
    version: 'v2.0.0',
    date: '2025-01-20T09:00:00Z',
    author: 'dev@psj.io',
    categories: {
      features: [
        'React Router v7 framework mode with SSR + hydration',
        'Top-level section tabs scoping the navigation sidebar',
        'Content-addressed media asset manager (SHA-256 blobs)',
      ],
      fixes: [
        'Fixed race condition when committing during background GitHub push',
      ],
      performance: [
        'Switched SQLite to WAL mode for concurrent read/write throughput',
      ],
      security: [
        'Added Offline Client Release Mode with IP protection banner',
      ],
    },
  },
  {
    version: 'v1.5.2',
    date: '2024-11-02T14:30:00Z',
    author: 'founder@psj.io',
    categories: {
      fixes: [
        'Patched TOC scrollspy firing on hidden headings',
        'Fixed admonition callouts collapsing nested lists',
      ],
      performance: [
        'Lazy-loaded Mermaid and KaTeX bundles',
      ],
    },
  },
  {
    version: 'v1.0.0',
    date: '2024-09-01T08:00:00Z',
    author: 'founder@psj.io',
    categories: {
      features: [
        'Initial public release of PSJ Docs Platform',
        'Frontmatter-driven sidebar with sidebar_position sorting',
        'Standalone Electron desktop distribution',
      ],
    },
  },
];

export function getMilestone(version: string): ReleaseNoteMilestone | undefined {
  return releaseMilestones.find((m) => m.version === version);
}
