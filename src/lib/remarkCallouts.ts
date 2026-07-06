// ─── Remark plugins for admonitions ─────────────────────────────────────────
// Fumadocs-style architecture: callouts are transformed at the MDAST level
// (compile time) into <Callout> JSX elements, instead of intercepting
// blockquotes at render time with React children traversal.
//
// Two syntaxes are supported, matching what Fumadocs ships:
//
// 1. GitHub blockquote alerts          2. Docusaurus admonition directives
//    > [!NOTE]                            :::tip[Optional title]
//    > content                            content
//                                         :::
//
// Both compile to:  <Callout type="..." title?="...">children</Callout>

import { visit } from 'unist-util-visit';
import type { Root, Blockquote, Paragraph, Text, BlockContent } from 'mdast';

const GITHUB_MARKER = /^\[!(NOTE|TIP|WARNING|IMPORTANT|CAUTION)\]\s*/i;

/** Map author-facing kind → Callout `type` prop. */
function normalizeKind(kind: string): string {
  const k = kind.toLowerCase();
  if (k === 'info') return 'note';
  if (k === 'danger' || k === 'caution') return 'caution';
  return k; // note | tip | warning | important
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type MdxJsxFlowElement = any;

function toCalloutElement(
  kind: string,
  children: BlockContent[],
  title?: string,
): MdxJsxFlowElement {
  const attributes: MdxJsxFlowElement[] = [
    { type: 'mdxJsxAttribute', name: 'type', value: normalizeKind(kind) },
  ];
  if (title) {
    attributes.push({ type: 'mdxJsxAttribute', name: 'title', value: title });
  }
  return { type: 'mdxJsxFlowElement', name: 'Callout', attributes, children };
}

// ─── 1) GitHub blockquote alerts:  > [!TIP] ─────────────────────────────────

export function remarkGithubCallouts() {
  return (tree: Root) => {
    visit(tree, 'blockquote', (node: Blockquote, index, parent) => {
      if (!parent || typeof index !== 'number') return;

      const firstBlock = node.children[0];
      if (!firstBlock || firstBlock.type !== 'paragraph') return;

      const para = firstBlock as Paragraph;
      const firstInline = para.children[0];
      if (!firstInline || firstInline.type !== 'text') return;

      const match = GITHUB_MARKER.exec((firstInline as Text).value);
      if (!match) return;

      // Strip the marker from the first text node.
      // `\s*` in the pattern also consumes the soft line break after it.
      (firstInline as Text).value = (firstInline as Text).value.slice(match[0].length);

      const children = [...node.children];

      // If the marker was alone on its line, the text node (or whole
      // paragraph) is now empty — drop it so no phantom gap is emitted.
      if ((firstInline as Text).value === '') {
        para.children.shift();
        // A hard break directly after the marker is also noise
        if (para.children[0]?.type === 'break') para.children.shift();
        if (para.children.length === 0) children.shift();
      }

      parent.children[index] = toCalloutElement(match[1], children as BlockContent[]);
    });
  };
}

// ─── 2) Docusaurus directives:  :::tip[Title] ... ::: ───────────────────────
// Requires remark-directive earlier in the plugin chain to parse the syntax.

const DIRECTIVE_KINDS = new Set(['note', 'tip', 'warning', 'important', 'caution', 'info', 'danger']);

export function remarkAdmonitions() {
  return (tree: Root) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    visit(tree, (node: any, index, parent: any) => {
      if (node.type !== 'containerDirective') return;
      if (!parent || typeof index !== 'number') return;
      if (!DIRECTIVE_KINDS.has(String(node.name).toLowerCase())) return;

      // Directive label (:::tip[Custom title]) arrives as a marked paragraph
      let title: string | undefined;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const children = (node.children ?? []).filter((child: any) => {
        if (child.data?.directiveLabel) {
          title = (child.children ?? [])
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .map((c: any) => c.value ?? '')
            .join('');
          return false;
        }
        return true;
      });

      parent.children[index] = toCalloutElement(node.name, children, title);
    });
  };
}
