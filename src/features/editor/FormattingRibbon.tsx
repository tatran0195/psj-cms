import * as Tooltip from '@radix-ui/react-tooltip';
import {
  Bold, Italic, Strikethrough, List, ListOrdered, Code2, Link2,
  Table, Heading1, Heading2, Heading3, Heading4, Image as ImageIcon,
  Zap, MessageSquareQuote, Film,
} from 'lucide-react';

interface FormattingRibbonProps {
  onFormat: (action: FormatAction, value?: string) => void;
  onInsertAsset: () => void;
  onInsertTemplate: () => void;
  onInsertVideo?: () => void;
}

export type FormatAction =
  | 'bold' | 'italic' | 'strike' | 'h1' | 'h2' | 'h3' | 'h4'
  | 'ul' | 'ol' | 'code' | 'link' | 'table' | 'admonition';

const groups: { actions: { action: FormatAction; icon: React.ReactNode; label: string }[] }[] = [
  {
    actions: [
      { action: 'h1', icon: <Heading1 className="h-4 w-4" strokeWidth={1.75} />, label: 'Heading 1' },
      { action: 'h2', icon: <Heading2 className="h-4 w-4" strokeWidth={1.75} />, label: 'Heading 2' },
      { action: 'h3', icon: <Heading3 className="h-4 w-4" strokeWidth={1.75} />, label: 'Heading 3' },
      { action: 'h4', icon: <Heading4 className="h-4 w-4" strokeWidth={1.75} />, label: 'Heading 4' },
    ],
  },
  {
    actions: [
      { action: 'bold', icon: <Bold className="h-4 w-4" strokeWidth={2} />, label: 'Bold' },
      { action: 'italic', icon: <Italic className="h-4 w-4" strokeWidth={2} />, label: 'Italic' },
      { action: 'strike', icon: <Strikethrough className="h-4 w-4" strokeWidth={2} />, label: 'Strikethrough' },
    ],
  },
  {
    actions: [
      { action: 'ul', icon: <List className="h-4 w-4" strokeWidth={1.75} />, label: 'Bullet list' },
      { action: 'ol', icon: <ListOrdered className="h-4 w-4" strokeWidth={1.75} />, label: 'Numbered list' },
    ],
  },
  {
    actions: [
      { action: 'code', icon: <Code2 className="h-4 w-4" strokeWidth={1.75} />, label: 'Code block' },
      { action: 'link', icon: <Link2 className="h-4 w-4" strokeWidth={1.75} />, label: 'Insert link' },
      { action: 'table', icon: <Table className="h-4 w-4" strokeWidth={1.75} />, label: 'Markdown table' },
      { action: 'admonition', icon: <MessageSquareQuote className="h-4 w-4" strokeWidth={1.75} />, label: 'Admonition' },
    ],
  },
];

function ToolbarButton({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <button
          onClick={onClick}
          className="flex h-8 w-8 items-center justify-center rounded-md transition-colors hover:bg-[var(--color-surface-elevated)]"
          style={{ color: 'var(--color-text-secondary)' }}
          aria-label={label}
        >
          {icon}
        </button>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content className="rounded-md px-2 py-1 text-[11px] shadow-lg" style={{ background: 'var(--color-surface-elevated)', color: 'var(--color-text-primary)' }} sideOffset={6}>
          {label}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

export function FormattingRibbon({ onFormat, onInsertAsset, onInsertTemplate, onInsertVideo }: FormattingRibbonProps) {
  return (
    <div className="flex flex-wrap items-center gap-1 border-b px-2 py-1.5" style={{ borderColor: 'var(--color-border)' }}>
      {groups.map((group, gi) => (
        <div key={gi} className="flex items-center gap-0.5">
          {group.actions.map((a) => (
            <ToolbarButton key={a.action} icon={a.icon} label={a.label} onClick={() => onFormat(a.action)} />
          ))}
          {gi < groups.length - 1 && <div className="mx-1 h-5 w-px" style={{ background: 'var(--color-border)' }} />}
        </div>
      ))}

      <div className="mx-1 h-5 w-px" style={{ background: 'var(--color-border)' }} />

      <ToolbarButton icon={<ImageIcon className="h-4 w-4" strokeWidth={1.75} />} label="Insert asset" onClick={onInsertAsset} />
      {onInsertVideo && (
        <ToolbarButton icon={<Film className="h-4 w-4" strokeWidth={1.75} />} label="Insert video (YouTube / Vimeo / file)" onClick={onInsertVideo} />
      )}
      <button
        onClick={onInsertTemplate}
        className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] font-medium transition-colors hover:bg-[var(--color-accent-teal-bg)]"
        style={{ color: 'var(--color-accent-teal)' }}
      >
        <Zap className="h-3.5 w-3.5" strokeWidth={1.75} />Insert Template
      </button>
    </div>
  );
}
