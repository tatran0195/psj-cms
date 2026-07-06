// Fumadocs-style <Banner> — dismissible announcement strip for MDX documents.
// `id` persists dismissal in localStorage (like fumadocs-ui Banner).
//
//   <Banner id="v3-beta" variant="rainbow">v3.0 beta is out — try it now!</Banner>

import { useState } from 'react';
import { X } from 'lucide-react';

interface BannerProps {
  id?: string;
  variant?: 'normal' | 'rainbow';
  children: React.ReactNode;
}

export function Banner({ id, variant = 'normal', children }: BannerProps) {
  const storageKey = id ? `psj-banner-${id}` : null;
  const [dismissed, setDismissed] = useState(() => {
    if (!storageKey) return false;
    try { return localStorage.getItem(storageKey) === '1'; } catch { return false; }
  });

  if (dismissed) return null;

  const dismiss = () => {
    setDismissed(true);
    if (storageKey) {
      try { localStorage.setItem(storageKey, '1'); } catch { /* private mode */ }
    }
  };

  return (
    <div
      className="not-prose relative my-5 flex items-center justify-center gap-3 overflow-hidden rounded-lg border px-10 py-3 text-center text-[13px] font-medium"
      style={
        variant === 'rainbow'
          ? { borderColor: 'transparent', color: 'var(--color-text-primary)' }
          : { borderColor: 'var(--color-border)', background: 'var(--color-surface-elevated)', color: 'var(--color-text-primary)' }
      }
      role="status"
    >
      {variant === 'rainbow' && (
        <div
          className="absolute inset-0 opacity-25"
          style={{ background: 'linear-gradient(90deg, #14b8a6, #3b82f6, #a855f7, #14b8a6)', backgroundSize: '300% 100%', animation: 'shimmer 6s linear infinite' }}
          aria-hidden
        />
      )}
      <span className="relative">{children}</span>
      {id && (
        <button
          onClick={dismiss}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 transition-colors hover:bg-black/10"
          style={{ color: 'var(--color-text-tertiary)' }}
          aria-label="Dismiss banner"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
