// Steps using CSS counters — the same architecture fumadocs-ui uses:
// the container owns the counter + vertical guideline; each step renders
// its number bubble from the counter, so ordering is automatic and steps
// can be authored as loose markdown children too.

import React from 'react';

interface StepsProps {
  children: React.ReactNode;
}

interface StepProps {
  title?: string;
  children: React.ReactNode;
}

export function Steps({ children }: StepsProps) {
  return (
    <div
      className="psj-steps not-prose relative my-6 ml-4 border-l pl-8"
      style={{ borderColor: 'var(--color-border)', counterReset: 'step' }}
    >
      {children}
    </div>
  );
}

export function Step({ title, children }: StepProps) {
  return (
    <div className="psj-step relative pb-7 last:pb-1" style={{ counterIncrement: 'step' }}>
      {/* Number bubble — content comes from the CSS counter (see index.css) */}
      <span
        className="psj-step-bubble absolute -left-12 top-0 flex h-8 w-8 items-center justify-center rounded-full border text-[12px] font-semibold"
        style={{
          background: 'var(--color-surface-elevated)',
          borderColor: 'var(--color-border)',
          color: 'var(--color-text-primary)',
        }}
        aria-hidden
      />
      {title && (
        <h4 className="mb-1.5 pt-1 text-[15px] font-semibold" style={{ color: 'var(--color-text-primary)' }}>
          {title}
        </h4>
      )}
      <div
        className="text-[14px] leading-relaxed [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 [&_p]:my-2"
        style={{ color: 'var(--color-text-secondary)' }}
      >
        {children}
      </div>
    </div>
  );
}
