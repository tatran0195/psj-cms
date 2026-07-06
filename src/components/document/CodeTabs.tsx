import React, { useMemo, useState, useId } from 'react';
import { motion } from 'framer-motion';
import { CodeBlock } from './CodeBlock';

type CodeTabItemShape = {
  label: string;
  language?: string;
  code: string;
};

interface CodeTabsProps {
  items?: CodeTabItemShape[];
  children?: React.ReactNode;
  compact?: boolean;
  defaultValue?: string;
}

interface CodeTabProps {
  label: string;
  language?: string;
  children: React.ReactNode;
}

export function CodeTab({ label, language, children }: CodeTabProps) {
  return <div data-code-tab={label} data-language={language}>{children}</div>;
}

function normalizeItems(items?: CodeTabItemShape[], children?: React.ReactNode): CodeTabItemShape[] {
  if (items && items.length > 0) return items;

  const extracted = React.Children.toArray(children)
    .filter(React.isValidElement)
    .map((child) => {
      const el = child as React.ReactElement<{ label: string; language?: string; children: React.ReactNode }>;
      return {
        label: el.props.label,
        language: el.props.language,
        code: String(el.props.children ?? '').replace(/^\n+|\n+$/g, ''),
      };
    })
    .filter((item) => item.label);

  return extracted;
}

export function CodeTabs({ items, children, compact = false, defaultValue }: CodeTabsProps) {
  const normalized = useMemo(() => normalizeItems(items, children), [items, children]);
  const initialIdx = Math.max(0, normalized.findIndex((i) => i.label === defaultValue));
  const [activeIdx, setActiveIdx] = useState(initialIdx >= 0 ? initialIdx : 0);
  const layoutId = useId(); // unique per instance — prevents indicator bleeding across groups

  if (normalized.length === 0) return null;

  const active = normalized[activeIdx] || normalized[0];

  return (
    <div
      className={compact ? 'overflow-hidden' : 'my-5 overflow-hidden rounded-lg border'}
      style={compact ? undefined : { borderColor: 'var(--color-border)' }}
    >
      <div
        className="flex overflow-x-auto border-b"
        style={{
          borderColor: 'var(--color-border)',
          background: compact ? 'transparent' : 'var(--color-surface-elevated)',
        }}
      >
        {normalized.map((item, i) => {
          const isActive = activeIdx === i;
          return (
            <button
              key={`${item.label}-${i}`}
              onClick={() => setActiveIdx(i)}
              className="relative shrink-0 px-4 py-2.5 text-[12px] font-medium transition-colors"
              style={{ color: isActive ? 'var(--color-accent-teal)' : 'var(--color-text-secondary)' }}
            >
              {item.label}
              {isActive && (
                <motion.div
                  layoutId={`code-tab-${layoutId}`}
                  className="absolute bottom-0 inset-x-0 h-0.5"
                  style={{ background: 'var(--color-accent-teal)' }}
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                />
              )}
            </button>
          );
        })}
      </div>
      <div>
        <motion.div
          key={`${active.label}-${active.language || 'text'}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.15 }}
        >
          <CodeBlock language={active.language} code={active.code} />
        </motion.div>
      </div>
    </div>
  );
}

// Alias for MDX authors who prefer <CodeBlockTabs>
export const CodeBlockTabs = CodeTabs;
