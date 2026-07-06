// Core tree node representing documentation structure from SQLite/cms.db
export interface TreeNode {
  name: string;
  path: string;
  isFile: boolean;
  title?: string; // From frontmatter 'title' or 'sidebar_label'
  sidebar_position?: number; // From frontmatter for custom numeric sorting
  isHidden?: boolean; // From frontmatter 'sidebar_hidden: true'
  icon?: string; // Folder icon id (from IconPicker registry) — folders only
  section?: 'guides' | 'api' | 'architecture' | 'release-notes'; // Top-level tab scoping
  children: { [key: string]: TreeNode };
}

export interface MediaAsset {
  hash: string; // SHA-256 blob hash in SQLite
  filename: string; // e.g., 'system-architecture.png'
  path: string; // e.g., '/assets/system-architecture.png'
  mime_type: string; // e.g., 'image/png', 'image/svg+xml'
  size_bytes: number;
  uploaded_at: string;
  base64_data?: string; // For offline rendering / embedding
}

export interface DocumentTemplate {
  id: 'blank' | 'tutorial' | 'api_reference' | 'release_note' | 'troubleshooting' | 'folder_bundle';
  label: string;
  description: string;
  iconName: string; // Lucide icon string
  type: 'file' | 'folder';
  default_content: string; // Pre-seeded Markdown scaffolding structure
}

export interface Branch {
  name: string;
  head_version: string;
  is_draft: boolean;
}

export interface DocumentMeta {
  title: string;
  author: string;
  updated_at: string;
  reading_time: string;
  word_count: number;
  version: string;
  locale: string;
}

export interface SearchResult {
  path: string;
  title: string;
  section_heading?: string;
  snippet: string;
  version: string;
}

export interface DiffEntry {
  old_line: number | null;
  new_line: number | null;
  type: 'add' | 'delete' | 'unchanged';
  content: string;
}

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

export type SectionId = 'guides' | 'api' | 'architecture' | 'release-notes';

export interface TopbarSection {
  id: SectionId;
  label: string;
  icon: string;
  pathPrefix: string;
}
