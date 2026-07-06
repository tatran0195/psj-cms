// Document templates for creating new files/folders.
import type { DocumentTemplate } from '../types';

export const documentTemplates: DocumentTemplate[] = [
  {
    id: 'blank',
    label: 'Blank Document',
    description: 'An empty markdown container to start from scratch.',
    iconName: 'FileText',
    type: 'file',
    default_content: `---
title: Untitled
description: One-line summary shown under the title and used for SEO.
---

# Untitled

`,
  },
  {
    id: 'tutorial',
    label: 'Tutorial & How-To',
    description: 'Step-by-step guide with prerequisites and troubleshooting.',
    iconName: 'GraduationCap',
    type: 'file',
    default_content: `---
title: Title of the Tutorial
description: What the reader will accomplish by following this guide.
tags: [tutorial]
---

# Title of the Tutorial

## Overview

Briefly describe what the reader will accomplish.

## Prerequisites

- Requirement one
- Requirement two

## Step-by-Step Instructions

### Step 1 — First step

Explain the first step here.

### Step 2 — Second step

Explain the next step.

\`\`\`bash
echo "example command"
\`\`\`

## Verification

How to confirm everything worked.

## Troubleshooting

Common pitfalls and fixes.
`,
  },
  {
    id: 'api_reference',
    label: 'API Endpoint Spec',
    description: 'REST method, parameters table, and response examples.',
    iconName: 'Code2',
    type: 'file',
    default_content: `---
title: Endpoint Name
description: API endpoint specification.
tags: [api]
---

# Endpoint Name

\`POST /v1/resource\`

## Authentication

Requires a bearer token with \`resource:write\` scope.

## Request Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| \`name\` | string | yes | Resource name |
| \`ttl\` | number | no | Time-to-live in seconds |

## Response

\`\`\`json
{
  "id": "res_123",
  "status": "created"
}
\`\`\`

## Error Codes

| Status | Meaning |
| --- | --- |
| \`400\` | Invalid parameters |
| \`401\` | Unauthorized |
`,
  },
  {
    id: 'release_note',
    label: 'Release Note',
    description: 'Categorized changelog milestone for a new version.',
    iconName: 'Rocket',
    type: 'file',
    default_content: `---
title: Version X.Y.Z
description: Release notes for version X.Y.Z.
tags: [release-notes]
---

# Version X.Y.Z

Released **Date** by \`Author\`.

## ✨ New Features

-

## 🐛 Bug Fixes

-

## ⚡ Performance

-

## 🔒 Security & IP Protection

-
`,
  },
  {
    id: 'troubleshooting',
    label: 'Troubleshooting FAQ',
    description: 'Problem statement, symptoms, root cause, and resolution.',
    iconName: 'HelpCircle',
    type: 'file',
    default_content: `---
title: Symptom Title
description: Troubleshooting FAQ entry.
---

# Symptom Title

## Problem Statement

Describe the issue users encounter.

## Symptoms

- Observable symptom one
- Observable symptom two

## Root Cause

Explain why this happens.

## Resolution Steps

1. First resolution action.
2. Second resolution action.

> [!NOTE]
> Prevent recurrence with this setting.
`,
  },
  {
    id: 'folder_bundle',
    label: 'Tutorial Bundle',
    description: 'Auto-scaffolds an index.md overview + setup.md guide.',
    iconName: 'FolderTree',
    type: 'folder',
    default_content: `Scaffolds the following structure:

  index.md   — section overview & navigation
  setup.md   — environment setup walkthrough
`,
  },
];

export function getTemplate(id: string): DocumentTemplate | undefined {
  return documentTemplates.find((t) => t.id === id);
}
