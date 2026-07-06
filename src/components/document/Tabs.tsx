// Tabs built on Radix primitives (the same foundation fumadocs-ui uses).
// Segmented-control tab list on a muted strip; panels render inside the card.
// Supports both authoring conventions:
//   <Tabs defaultValue="ts"><TabItem value="ts" label="TypeScript">…</TabItem></Tabs>
//   <Tabs items={['TypeScript','Python']}><Tab value="TypeScript">…</Tab></Tabs>

import React, { useMemo } from 'react';
import * as TabsPrimitive from '@radix-ui/react-tabs';

interface TabsProps {
  children: React.ReactNode;
  defaultValue?: string;
  /** fumadocs-style: list of tab labels; children <Tab> matched by value/order */
  items?: string[];
}

interface TabItemProps {
  value: string;
  label?: string;
  children: React.ReactNode;
}

interface ParsedTab {
  value: string;
  label: string;
  content: React.ReactNode;
}

function parseTabs(children: React.ReactNode, items?: string[]): ParsedTab[] {
  const elements = React.Children.toArray(children).filter(React.isValidElement);

  return elements.map((child, index) => {
    const props = child.props as Partial<TabItemProps>;
    const fallbackLabel = items?.[index] ?? `Tab ${index + 1}`;
    const value = props.value ?? fallbackLabel;
    return {
      value,
      label: props.label ?? (items?.includes(value) ? value : fallbackLabel),
      content: props.children,
    };
  });
}

export function Tabs({ children, defaultValue, items }: TabsProps) {
  const tabs = useMemo(() => parseTabs(children, items), [children, items]);
  if (tabs.length === 0) return null;

  return (
    <TabsPrimitive.Root
      defaultValue={defaultValue ?? tabs[0].value}
      className="my-5 overflow-hidden rounded-xl border not-prose"
      style={{ borderColor: 'var(--color-border)', background: 'var(--color-surface)' }}
    >
      {/* Muted strip with segmented-control triggers */}
      <TabsPrimitive.List
        aria-label="Tabs"
        className="flex flex-wrap gap-1 border-b p-1.5"
        style={{ borderColor: 'var(--color-border)', background: 'var(--color-surface-elevated)' }}
      >
        {tabs.map((tab) => (
          <TabsPrimitive.Trigger
            key={tab.value}
            value={tab.value}
            className="rounded-md px-3 py-1.5 text-[13px] font-medium outline-none transition-colors
                       focus-visible:ring-2 focus-visible:ring-[var(--color-accent-teal)]/50
                       data-[state=inactive]:text-[var(--color-text-tertiary)]
                       data-[state=inactive]:hover:text-[var(--color-text-primary)]
                       data-[state=active]:bg-[var(--color-surface)]
                       data-[state=active]:text-[var(--color-accent-teal)]
                       data-[state=active]:shadow-sm"
          >
            {tab.label}
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>

      {tabs.map((tab) => (
        <TabsPrimitive.Content
          key={tab.value}
          value={tab.value}
          className="p-4 text-[14px] leading-relaxed outline-none
                     data-[state=active]:animate-[fadeIn_0.15s_ease-out]
                     [&>*:first-child]:mt-0 [&>*:last-child]:mb-0"
          style={{ color: 'var(--color-text-secondary)' }}
        >
          {tab.content}
        </TabsPrimitive.Content>
      ))}
    </TabsPrimitive.Root>
  );
}

export function TabItem({ children }: TabItemProps) {
  // Structural marker only — Tabs reads props and renders content itself
  return <>{children}</>;
}
