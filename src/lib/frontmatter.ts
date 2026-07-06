// ─── YAML Frontmatter parser / serializer ───────────────────────────────────
// Documents carry their own metadata (like Fumadocs / Docusaurus / Starlight):
//
//   ---
//   title: Introduction
//   description: What PSJ Docs is and why it exists.
//   sidebar_label: Intro
//   sidebar_position: 1
//   tags: [getting-started, basics]
//   draft: false
//   ---
//
// Supports the subset of YAML that doc frontmatter actually uses:
// strings (plain / quoted), numbers, booleans, inline arrays, and block lists.

export type FrontmatterValue = string | number | boolean | string[];
export type Frontmatter = Record<string, FrontmatterValue>;

export interface FrontmatterResult {
  /** Parsed key/value metadata (empty object when no frontmatter block). */
  data: Frontmatter;
  /** Markdown body with the frontmatter block removed. */
  body: string;
  /** Raw frontmatter block text (without delimiters), for round-tripping. */
  raw: string;
  /** Whether a frontmatter block was present. */
  present: boolean;
}

const FM_PATTERN = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*\r?\n?/;

function parseScalar(value: string): FrontmatterValue {
  const v = value.trim();
  // Quoted string
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    return v.slice(1, -1);
  }
  // Inline array: [a, b, c]
  if (v.startsWith('[') && v.endsWith(']')) {
    return v
      .slice(1, -1)
      .split(',')
      .map((s) => parseScalar(s) as string)
      .map(String)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (v !== '' && !Number.isNaN(Number(v))) return Number(v);
  return v;
}

export function parseFrontmatter(markdown: string): FrontmatterResult {
  const match = FM_PATTERN.exec(markdown);
  if (!match) {
    return { data: {}, body: markdown, raw: '', present: false };
  }

  const raw = match[1];
  const body = markdown.slice(match[0].length);
  const data: Frontmatter = {};

  const lines = raw.split(/\r?\n/);
  let currentListKey: string | null = null;

  for (const line of lines) {
    if (!line.trim() || line.trim().startsWith('#')) continue;

    // Block list item:  "  - value"
    const listItem = /^\s+-\s+(.*)$/.exec(line);
    if (listItem && currentListKey) {
      const arr = (data[currentListKey] as string[] | undefined) ?? [];
      arr.push(String(parseScalar(listItem[1])));
      data[currentListKey] = arr;
      continue;
    }

    // key: value
    const kv = /^([\w][\w.-]*)\s*:\s*(.*)$/.exec(line);
    if (kv) {
      const [, key, value] = kv;
      if (value.trim() === '') {
        // Start of a block list
        currentListKey = key;
        data[key] = [];
      } else {
        currentListKey = null;
        data[key] = parseScalar(value);
      }
    }
  }

  return { data, body, raw, present: true };
}

export function stringifyFrontmatter(data: Frontmatter): string {
  const lines = Object.entries(data).map(([key, value]) => {
    if (Array.isArray(value)) return `${key}: [${value.join(', ')}]`;
    if (typeof value === 'string' && /[:#'"[\]{}]/.test(value)) return `${key}: "${value.replace(/"/g, '\\"')}"`;
    return `${key}: ${value}`;
  });
  return `---\n${lines.join('\n')}\n---\n`;
}

/** Upsert frontmatter keys into a markdown document, preserving the body. */
export function withFrontmatter(markdown: string, patch: Frontmatter): string {
  const { data, body } = parseFrontmatter(markdown);
  return stringifyFrontmatter({ ...data, ...patch }) + '\n' + body.replace(/^\n+/, '');
}
