/**
 * PSJ Docs Platform — Core Domain Types
 * 
 * This module defines the core domain entities for the PSJ Docs Platform.
 * These types represent the business domain and are independent of any
 * framework or UI implementation.
 * 
 * @see https://docs.psj.dev/docs/architecture/domain-model
 */

// ─── Section Identifiers ────────────────────────────────────────────────────

export type SectionId = 'guides' | 'api' | 'architecture' | 'release-notes';

// ─── Document Tree Node ────────────────────────────────────────────────────

/**
 * Represents a node in the documentation tree structure.
 * Maps to a row in the SQLite `documents` table with hierarchical relationships.
 */
export interface TreeNode {
  name: string;
  path: string;
  isFile: boolean;
  title?: string;
  sidebar_position?: number;
  isHidden?: boolean;
  icon?: string;
  section?: SectionId;
  children: { [key: string]: TreeNode };
}

// ─── Media Assets ───────────────────────────────────────────────────────────

/**
 * Represents a binary asset stored in the SQLite `blobs` table.
 * Assets are content-addressed via SHA-256 hash.
 */
export interface MediaAsset {
  hash: string;
  filename: string;
  path: string;
  mime_type: string;
  size_bytes: number;
  uploaded_at: string;
  base64_data?: string;
}

// ─── Document Templates ─────────────────────────────────────────────────────

export interface DocumentTemplate {
  id: 'blank' | 'tutorial' | 'api_reference' | 'release_note' | 'troubleshooting' | 'folder_bundle';
  label: string;
  description: string;
  iconName: string;
  type: 'file' | 'folder';
  default_content: string;
}

// ─── Branches ───────────────────────────────────────────────────────────────

export interface Branch {
  name: string;
  head_version: string;
  is_draft: boolean;
}

// ─── Document Metadata ─────────────────────────────────────────────────────

export interface DocumentMeta {
  title: string;
  author: string;
  updated_at: string;
  reading_time: string;
  word_count: number;
  version: string;
  locale: string;
}

// ─── Search Results ─────────────────────────────────────────────────────────

export interface SearchResult {
  path: string;
  title: string;
  section_heading?: string;
  snippet: string;
  version: string;
}

// ── Diff Entries ───────────────────────────────────────────────────────────

export interface DiffEntry {
  old_line: number | null;
  new_line: number | null;
  type: 'add' | 'delete' | 'unchanged';
  content: string;
}

// ─── Release Milestones ─────────────────────────────────────────────────────

export interface ReleaseNoteMilestone {
  version: string;
  date: string;
  author: string;
  categories: {
    features?: string[];
    fixes?: string[];
    performance?: string[];
    security?: string[];
  };
}

// ─── Topbar Sections ────────────────────────────────────────────────────────

export interface TopbarSection {
  id: SectionId;
  label: string;
  icon: string;
  pathPrefix: string;
}

// ─── Commit History ─────────────────────────────────────────────────────────

export interface Commit {
  id: string;
  author: string;
  date: string;
  message: string;
  version: string;
}

// ─── Document Versions ──────────────────────────────────────────────────────

export interface DocVersion {
  version: string;
  markdown: string;
  date: string;
  author: string;
  message: string;
}

// ─── Document Content ───────────────────────────────────────────────────────

/**
 * Represents a document's content and metadata as loaded from SQLite.
 * The `markdown` field contains the raw MDX source; parsed fields are
 * derived from the frontmatter or computed at runtime.
 */
export interface DocContent {
  path: string;
  markdown: string;
  author: string;
  updated_at: string;
  versions: DocVersion[];
  history: Commit[];
  /** Active rendering locale. */
  locale?: 'en' | 'ja';
  /** True when the current locale has no translation and fell back to English. */
  isLocaleFallback?: boolean;
}
