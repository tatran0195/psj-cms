// Document content store — simulates SQLite-backed markdown + version history.
// In production this comes from React Router v7 loaders querying cms.db.

import { releaseMilestones } from './releaseData';

export interface Commit {
  id: string;
  author: string;
  date: string;
  message: string;
  version: string;
}

export interface DocVersion {
  version: string;
  markdown: string;
  date: string;
  author: string;
  message: string;
}

export interface DocContent {
  path: string;
  markdown: string;
  author: string;
  updated_at: string;
  versions: DocVersion[];
  history: Commit[];
  /** Current rendered locale. */
  locale?: 'en' | 'ja';
  /** True when no localized content exists and we fell back to English. */
  isLocaleFallback?: boolean;
}

const introV1 = `# Introduction

Welcome to **PSJ Docs Platform** — a next-generation documentation engine.

PSJ Docs is built on a WAL-mode SQLite database and ships as a standalone
offline desktop application.

## What is it?

A database-driven CMS for technical documentation with Git-like versioning.

## Key Features

- SQLite WAL storage
- Offline desktop mode
- Version branching

> [!NOTE]
> This is the initial release. Some APIs may change before v2.
`;

const introCurrent = `---
title: Introduction
description: What PSJ Docs Platform is, how it stores documentation in SQLite, and why it ships as an offline desktop app.
sidebar_label: Intro
sidebar_position: 1
tags: [getting-started, overview]
---

# Introduction

Welcome to **PSJ Docs Platform** — a next-generation documentation engine powered
by React Router v7 (SSR + Hydration).

PSJ Docs is built on a WAL-mode SQLite database (\`cms.db\`) with Git-like delta
versioning, and ships as a standalone offline desktop application via Electron
and Bun.

## What is it?

A database-driven Content Management System for technical documentation. It
combines an instant full-text search index (SQLite FTS5) with a strict
separation of content and binary assets.

## Key Features

- ⚡ **SQLite WAL storage** with zero-config durability
- 🔀 **Git-like delta versioning** and branch switching
- 🖼️ **Content-addressed asset blobs** (SHA-256)
- 🔍 **Instant FTS5 search** across all branches
- 🚀 **Offline desktop distribution** (Electron / Bun)

## Architecture at a Glance

\`\`\`ts
const db = await Database.open('./cms.db', {
  mode: 'wal',
  enableDeltaVersioning: true,
});
\`\`\`

## Getting Started

Head over to the **Quickstart** guide to install the platform in under two minutes.

<Steps>
  <Step title="Install the CLI">
    Run \`npm install -g @psj/docs-cli\` to install the command line tooling.
  </Step>
  <Step title="Initialize your workspace">
    Execute \`psj init\` inside your project — this creates \`cms.db\` in WAL mode.
  </Step>
  <Step title="Start writing">
    Launch \`psj dev\` and open the editor. Every save becomes a delta commit.
  </Step>
</Steps>

## Interactive MDX

This page is rendered with **real MDX** — React components live inside markdown:

:::note[Two admonition syntaxes]
GitHub blockquote alerts (\`> [!TIP]\`) **and** Docusaurus directives (\`:::note\`)
are both compiled to the same \`<Callout>\` component by remark plugins.
:::

<Tabs defaultValue="ts">
  <TabItem value="ts" label="TypeScript">
    Install the typed SDK with \`npm install @psj/sdk\` and enjoy full IntelliSense.
  </TabItem>
  <TabItem value="py" label="Python">
    Run \`pip install psj-sdk\` — supports Python 3.10+ with async APIs.
  </TabItem>
  <TabItem value="go" label="Go">
    Fetch the module via \`go get github.com/psj/sdk-go\`.
  </TabItem>
</Tabs>

<CardGrid columns={2}>
  <Card title="Quickstart" description="Zero to docs in two minutes." />
  <Card title="API Reference" description="REST + GraphQL endpoint specs." />
</CardGrid>

<Accordion>
  <AccordionItem title="Does it work fully offline?">
    Yes — the entire documentation set, search index, and version history ship
    inside a single SQLite file with the desktop build.
  </AccordionItem>
  <AccordionItem title="How is IP protected in client releases?">
    Publishing runs SHA-256 garbage collection that mathematically scrubs
    internal drafts and orphan blobs from the release database.
  </AccordionItem>
</Accordion>

> [!TIP]
> Use \`⌘K\` (or \`Ctrl+K\`) anywhere to open the global search overlay.

> [!WARNING]
> The legacy \`docs.config.js\` file is deprecated and will be removed in v3.0.
`;

const versioningMd = `# Git-like Versioning

PSJ Docs stores every change as a delta against its parent, mirroring Git's
object model but inside a single SQLite file.

## How Deltas Work

Each document write produces a new *version object* containing only the lines
that changed since the parent. This keeps \`cms.db\` compact even with thousands
of edits.

| Concept | Git | PSJ Docs |
| --- | --- | --- |
| Object store | \`.git/objects\` | \`objects\` table |
| Tree snapshot | tree | \`versions\` row |
| Branch ref | \`refs/heads\` | \`branches\` table |

## Branches

A branch points at a version head. Switching branches is instant because the
working tree is rendered lazily from deltas.

\`\`\`bash
# Publish a branch (client release)
psj publish --branch main --release
\`\`\`

> [!IMPORTANT]
> Publishing triggers SHA-256 garbage collection of orphan blobs for IP
> protection. This cannot be undone.
`;

const authMd = `---
title: Authentication
description: Obtain and use bearer tokens to authenticate against the PSJ Docs REST API.
tags: [api, security]
---

# Authentication

All REST endpoints require a bearer token issued from the console.

## Obtaining a Token

\`\`\`http
POST /v1/auth/token HTTP/1.1
Host: api.psj.dev
Content-Type: application/json

{
  "key": "psj_live_...",
  "scope": ["docs:read", "docs:write"]
}
\`\`\`

## Using the Token

<CodeBlockTabs defaultValue="TypeScript">
  <CodeTab label="TypeScript" language="ts">{\`const res = await fetch('/v1/documents', {
  headers: { Authorization: \\\`Bearer \\\${token}\\\` },
});\`}</CodeTab>
  <CodeTab label="cURL" language="bash">{\`curl https://api.psj.dev/v1/documents \\\\
  -H "Authorization: Bearer $TOKEN" \\\\
  -H "X-PSJ-Branch: main"\`}</CodeTab>
  <CodeTab label="Response" language="json">{\`{
  "documents": [],
  "next_cursor": null
}\`}</CodeTab>
</CodeBlockTabs>

| Header | Required | Description |
| --- | --- | --- |
| \`Authorization\` | yes | \`Bearer <token>\` |
| \`X-PSJ-Branch\` | no | Override branch (default \`main\`) |

## Error Codes

| Status | Meaning |
| --- | --- |
| \`401\` | Missing or invalid token |
| \`403\` | Token lacks required scope |
| \`429\` | Rate limit exceeded |

> [!NOTE]
> Tokens expire after 24 hours. Rotate them via the SDK.
`;

const archOverviewMd = `# System Architecture

PSJ Docs is a layered system optimized for read-heavy documentation workloads
and fully offline operation.

## Layers

1. **Storage** — SQLite (WAL mode) as the single source of truth.
2. **Versioning** — Delta object model inside \`objects\` table.
3. **Search** — FTS5 virtual table synced on every commit.
4. **Runtime** — React Router v7 SSR with hydration.
5. **Distribution** — Electron / Bun standalone builds.

## Request Flow

\`\`\`mermaid
flowchart LR
  Client --> Router[React Router v7]
  Router --> Loader
  Loader --> SQLite[(cms.db)]
  SQLite --> Render
\`\`\`

## Project Layout

<Files>
  <Folder name="psj-docs" defaultOpen>
    <Folder name="app" defaultOpen>
      <File name="root.tsx" />
      <File name="routes.ts" />
    </Folder>
    <Folder name="content">
      <File name="index.mdx" />
    </Folder>
    <File name="cms.db" />
    <File name="package.json" />
  </Folder>
</Files>

## SDK Client Options

<TypeTable
  type={{
    database: { type: 'string', description: 'Path to the cms.db file', required: true },
    mode: { type: "'wal' | 'rollback'", description: 'SQLite journal mode', default: "'wal'" },
    enableDeltaVersioning: { type: 'boolean', description: 'Git-like delta object storage', default: 'true' },
    onCommit: { type: '(commit: Commit) => void', description: 'Fired after each atomic commit' },
  }}
/>

## SDKs

Official client SDKs are provided for TypeScript, Python, Go, and Rust.

> [!TIP]
> The TypeScript SDK is fully typed and tree-shakeable.
`;

export const documents: Record<string, DocContent> = {
  'guides/getting-started/01-introduction.md': {
    path: 'guides/getting-started/01-introduction.md',
    markdown: introCurrent,
    author: 'PSJ Team',
    updated_at: '2025-03-14T10:00:00Z',
    versions: [
      {
        version: 'v2.1.0',
        markdown: introCurrent,
        date: '2025-03-14T10:00:00Z',
        author: 'dev@psj.io',
        message: 'Rewrite introduction with SSR + hydration detail',
      },
      {
        version: 'v2.0.0',
        markdown: introV1.replace('Welcome to **PSJ Docs Platform**', 'Welcome to **PSJ Docs**')
          + '\n> [!IMPORTANT]\n> SSR hydration landed in v2.\n',
        date: '2025-01-20T09:00:00Z',
        author: 'dev@psj.io',
        message: 'Add SSR hydration note',
      },
      {
        version: 'v1.0.0',
        markdown: introV1,
        date: '2024-09-01T08:00:00Z',
        author: 'founder@psj.io',
        message: 'Initial release of introduction doc',
      },
    ],
    history: [
      { id: 'a1f3c9', author: 'dev@psj.io', date: '2025-03-14T10:00:00Z', message: 'Rewrite introduction with SSR + hydration detail', version: 'v2.1.0' },
      { id: 'b7e2d4', author: 'dev@psj.io', date: '2025-02-08T14:22:00Z', message: 'Add offline desktop distribution section', version: 'v2.0.5' },
      { id: 'c0d9a1', author: 'dev@psj.io', date: '2025-01-20T09:00:00Z', message: 'Add SSR hydration note', version: 'v2.0.0' },
      { id: 'd4f8b2', author: 'founder@psj.io', date: '2024-09-01T08:00:00Z', message: 'Initial release of introduction doc', version: 'v1.0.0' },
    ],
  },
  'guides/core-concepts/02-versioning.md': {
    path: 'guides/core-concepts/02-versioning.md',
    markdown: versioningMd,
    author: 'PSJ Team',
    updated_at: '2025-03-10T12:00:00Z',
    versions: [
      { version: 'v2.1.0', markdown: versioningMd, date: '2025-03-10T12:00:00Z', author: 'dev@psj.io', message: 'Document delta object model' },
    ],
    history: [
      { id: 'e5a7c3', author: 'dev@psj.io', date: '2025-03-10T12:00:00Z', message: 'Document delta object model', version: 'v2.1.0' },
    ],
  },
  'api/overview/01-authentication.md': {
    path: 'api/overview/01-authentication.md',
    markdown: authMd,
    author: 'PSJ Team',
    updated_at: '2025-03-12T16:30:00Z',
    versions: [
      { version: 'v2.1.0', markdown: authMd, date: '2025-03-12T16:30:00Z', author: 'dev@psj.io', message: 'Add X-PSJ-Branch header docs' },
    ],
    history: [
      { id: 'f6b8d1', author: 'dev@psj.io', date: '2025-03-12T16:30:00Z', message: 'Add X-PSJ-Branch header docs', version: 'v2.1.0' },
      { id: 'a9c0e2', author: 'dev@psj.io', date: '2025-02-15T11:10:00Z', message: 'Add error code table', version: 'v2.0.1' },
    ],
  },
  'architecture/00-overview.md': {
    path: 'architecture/00-overview.md',
    markdown: archOverviewMd,
    author: 'PSJ Team',
    updated_at: '2025-03-11T09:15:00Z',
    versions: [
      { version: 'v2.1.0', markdown: archOverviewMd, date: '2025-03-11T09:15:00Z', author: 'dev@psj.io', message: 'Add layered architecture overview' },
    ],
    history: [
      { id: 'b1d2e3', author: 'dev@psj.io', date: '2025-03-11T09:15:00Z', message: 'Add layered architecture overview', version: 'v2.1.0' },
    ],
  },
};

// Locale overlays. In production this maps to (path, locale) rows in SQLite.
// Only translated pages are stored; untranslated pages intentionally fall back
// to the English source while preserving the selected locale state.
export const localizedDocuments: Partial<Record<'ja', Record<string, Partial<DocContent> & { markdown: string }>>> = {
  ja: {
    'guides/getting-started/01-introduction.md': {
      markdown: `---
title: はじめに
description: PSJ Docs Platform の概要、SQLite でのドキュメント保存、オフライン配布の仕組みを説明します。
sidebar_label: はじめに
sidebar_position: 1
tags: [getting-started, overview]
---

# はじめに

**PSJ Docs Platform** は、React Router v7（SSR + Hydration）で動作する次世代のドキュメントエンジンです。

PSJ Docs は WAL モードの SQLite データベース（\`cms.db\`）と Git ライクな差分バージョニングを組み合わせ、Electron / Bun による完全オフラインのデスクトップ配布にも対応します。

## これは何ですか？

技術ドキュメント向けのデータベース駆動 CMS です。SQLite FTS5 による全文検索と、コンテンツとバイナリアセットの厳格な分離を備えています。

## 主な機能

- ⚡ **SQLite WAL ストレージ** による堅牢な保存
- 🔀 **Git ライクな差分バージョニング** とブランチ切り替え
- 🖼️ **SHA-256 ベースのアセット管理**
- 🔍 **FTS5 による高速検索**
- 🚀 **Electron / Bun によるオフライン配布**

## はじめる

まずは **Quickstart** ガイドで、2 分以内にセットアップを完了できます。

:::tip[ショートカット]
どこからでも \`⌘K\`（または \`Ctrl+K\`）で検索オーバーレイを開けます。
:::
`,
      author: 'PSJ Team',
      updated_at: '2025-03-14T10:00:00Z',
    },
    'api/overview/01-authentication.md': {
      markdown: `---
title: 認証
description: PSJ Docs REST API にアクセスするための Bearer Token の取得と利用方法。
tags: [api, security]
---

# 認証

すべての REST エンドポイントでは、コンソールから発行された Bearer Token が必要です。

## トークンの取得

\`POST /v1/auth/token\`

\`\`\`http
POST /v1/auth/token HTTP/1.1
Host: api.psj.dev
Content-Type: application/json

{
  "key": "psj_live_...",
  "scope": ["docs:read", "docs:write"]
}
\`\`\`

## トークンの利用

<CodeBlockTabs defaultValue="TypeScript">
  <CodeTab label="TypeScript" language="ts">{\`const res = await fetch('/v1/documents', {
  headers: { Authorization: \\\`Bearer \\\${token}\\\` },
});\`}</CodeTab>
  <CodeTab label="cURL" language="bash">{\`curl https://api.psj.dev/v1/documents \\\\
  -H "Authorization: Bearer $TOKEN" \\\\
  -H "X-PSJ-Branch: main"\`}</CodeTab>
</CodeBlockTabs>

| Header | Required | Description |
| --- | --- | --- |
| \`Authorization\` | yes | \`Bearer <token>\` |
| \`X-PSJ-Branch\` | no | ブランチを上書き（既定: \`main\`） |

:::note
トークンは 24 時間で期限切れになります。SDK からローテーションしてください。
:::
`,
      author: 'PSJ Team',
      updated_at: '2025-03-12T16:30:00Z',
    },
  },
};

// Build normal-article markdown for a release-note document from milestone data
function buildReleaseNoteMarkdown(version: string): string | null {
  const milestone = releaseMilestones.find((m) => m.version === version);
  if (!milestone) return null;
  const date = new Date(milestone.date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const sections: { heading: string; items?: string[] }[] = [
    { heading: '## ✨ New Features', items: milestone.categories.features },
    { heading: '## 🐛 Bug Fixes', items: milestone.categories.fixes },
    { heading: '## ⚡ Performance', items: milestone.categories.performance },
    { heading: '## 🔒 Security & IP Protection', items: milestone.categories.security },
  ];
  let md = `# Version ${milestone.version.replace(/^v/, '')}\n\nReleased **${date}** by \`${milestone.author}\`.\n`;
  for (const s of sections) {
    if (s.items && s.items.length > 0) {
      md += `\n${s.heading}\n\n${s.items.map((i) => `- ${i}`).join('\n')}\n`;
    }
  }
  md += `\n> [!NOTE]\n> Full commit-level details are available via **📜 History / Blame** on this page.\n`;
  return md;
}

// Fallback generator for any document not explicitly authored above.
export function getDocument(path: string, locale: 'en' | 'ja' = 'en'): DocContent {
  const base = documents[path];
  const localized = locale !== 'en' ? localizedDocuments[locale]?.[path] : undefined;

  if (base || localized) {
    const source = base ?? {
      path,
      markdown: localized!.markdown,
      author: localized!.author || 'PSJ Team',
      updated_at: localized!.updated_at || new Date().toISOString(),
      versions: [],
      history: [],
    } as DocContent;
    if (localized) {
      return {
        ...source,
        ...localized,
        path,
        locale,
        isLocaleFallback: false,
        versions: source.versions?.length ? source.versions.map((v) => ({ ...v, markdown: localized.markdown })) : [],
        history: source.history ?? [],
      };
    }
    return { ...source, locale, isLocaleFallback: locale !== 'en' };
  }

  // Release-note documents render as normal articles built from milestone data
  if (path.startsWith('release-notes/')) {
    const version = (path.split('/').pop() || '').replace(/\.md$/i, '');
    const releaseMd = buildReleaseNoteMarkdown(version);
    if (releaseMd) {
      const milestone = releaseMilestones.find((m) => m.version === version)!;
      return {
        path,
        markdown: releaseMd,
        author: milestone.author,
        updated_at: milestone.date,
        locale,
        isLocaleFallback: locale !== 'en',
        versions: [
          { version: milestone.version, markdown: releaseMd, date: milestone.date, author: milestone.author, message: `Publish ${milestone.version} release notes` },
        ],
        history: [
          { id: milestone.version.replace(/[^0-9]/g, '').padEnd(6, '0'), author: milestone.author, date: milestone.date, message: `Publish ${milestone.version} release notes`, version: milestone.version },
        ],
      };
    }
  }

  const parts = path.split('/');
  const slug = parts[parts.length - 1].replace(/^\d+[-_]?/, '').replace(/\.md$/i, '').replace(/[-_]/g, ' ');
  const title = slug.replace(/\b\w/g, (c) => c.toUpperCase());
  const fallbackMd = `# ${title}

This document is part of the **PSJ Docs Platform** knowledge base.

## Overview

Content for this page is rendered from the SQLite \`documents\` table using
React Router v7 loaders. In a real deployment this markdown would be loaded
from \`cms.db\` and hydrated on the client.

## Next Steps

- Edit this page using the **✏️ Edit this page** button.
- Compare historical versions with **🔀 Compare Versions**.
- Review the commit trail via **📜 History / Blame**.

> [!NOTE]
> Pages without authored content fall back to this template.
`;
  return {
    path,
    markdown: fallbackMd,
    author: 'PSJ Team',
    updated_at: '2025-03-01T00:00:00Z',
    locale,
    isLocaleFallback: locale !== 'en',
    versions: [
      { version: 'v2.1.0', markdown: fallbackMd, date: '2025-03-01T00:00:00Z', author: 'dev@psj.io', message: 'Initial scaffold' },
    ],
    history: [
      { id: '000000', author: 'dev@psj.io', date: '2025-03-01T00:00:00Z', message: 'Initial scaffold', version: 'v2.1.0' },
    ],
  };
}

// Word count / reading-time now live in lib/content.ts (parseDoc().stats),
// the single content pipeline used by all views.
