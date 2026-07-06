// Accordions built on Radix primitives — grouped container with row
// dividers (one bordered card for the whole group, not per item).
// Supports both authoring conventions:
//   Ours:      <Accordion><AccordionItem title="…">…</AccordionItem></Accordion>
//   Fumadocs:  <Accordions><Accordion title="…">…</Accordion></Accordions>

import React from 'react';
import * as AccordionPrimitive from '@radix-ui/react-accordion';
import { ChevronDown } from 'lucide-react';

// ─── Group container ─────────────────────────────────────────────────────────

function AccordionGroup({ children }: { children: React.ReactNode }) {
  return (
    <AccordionPrimitive.Root
      type="multiple"
      className="not-prose my-5 divide-y overflow-hidden rounded-xl border"
      style={{
        borderColor: 'var(--color-border)',
        background: 'var(--color-surface)',
        // divide-y picks this up for the row separators
        ['--tw-divide-opacity' as string]: 1,
      }}
    >
      {children}
    </AccordionPrimitive.Root>
  );
}

// ─── Item ────────────────────────────────────────────────────────────────────

let autoId = 0;

export function AccordionItem({ title, children }: { title: string; children: React.ReactNode }) {
  // Stable value per mount; title keeps items addressable when unique
  const value = React.useMemo(() => `${title}-${autoId++}`, [title]);

  return (
    <AccordionPrimitive.Item
      value={value}
      className="group/acc"
      style={{ borderColor: 'var(--color-border)' }}
    >
      <AccordionPrimitive.Header asChild>
        <h3 className="m-0">
          <AccordionPrimitive.Trigger
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-[14px] font-medium outline-none transition-colors
                       hover:bg-[var(--color-surface-elevated)]/60
                       focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-accent-teal)]/50"
            style={{ color: 'var(--color-text-primary)' }}
          >
            {title}
            <ChevronDown
              className="h-4 w-4 shrink-0 transition-transform duration-200 group-data-[state=open]/acc:rotate-180"
              style={{ color: 'var(--color-text-tertiary)' }}
              aria-hidden
            />
          </AccordionPrimitive.Trigger>
        </h3>
      </AccordionPrimitive.Header>

      <AccordionPrimitive.Content
        className="overflow-hidden data-[state=open]:animate-[acc-down_0.2s_ease-out] data-[state=closed]:animate-[acc-up_0.2s_ease-out]"
      >
        <div
          className="px-4 pb-4 pt-0.5 text-[14px] leading-relaxed [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 [&_p]:my-2"
          style={{ color: 'var(--color-text-secondary)' }}
        >
          {children}
        </div>
      </AccordionPrimitive.Content>
    </AccordionPrimitive.Item>
  );
}

// ─── Public exports for both naming schemes ──────────────────────────────────

/** Fumadocs container name. */
export function Accordions({ children }: { children: React.ReactNode }) {
  return <AccordionGroup>{children}</AccordionGroup>;
}

/**
 * Polymorphic: with a `title` prop acts as an item (fumadocs style);
 * without one it is the group container (our original style).
 */
export function Accordion({ title, children }: { title?: string; children: React.ReactNode }) {
  if (title !== undefined) return <AccordionItem title={title}>{children}</AccordionItem>;
  return <AccordionGroup>{children}</AccordionGroup>;
}
