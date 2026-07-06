import { useState, useMemo } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { motion } from 'framer-motion';
import { X, Film, Check, Play, Clapperboard, FileVideo } from 'lucide-react';
import { parseVideoUrl, VideoEmbed } from '../document/VideoEmbed';

interface InsertVideoModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInsert: (markdown: string) => void;
}

export function InsertVideoModal({ open, onOpenChange, onInsert }: InsertVideoModalProps) {
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');

  const parsed = useMemo(() => (url.trim() ? parseVideoUrl(url.trim()) : null), [url]);
  const isValid = parsed !== null && parsed.provider !== 'unknown';

  const providerBadge = parsed?.provider === 'youtube'
    ? { label: 'YouTube', icon: <Play className="h-3.5 w-3.5" />, color: '#ff4d4d' }
    : parsed?.provider === 'vimeo'
      ? { label: 'Vimeo', icon: <Clapperboard className="h-3.5 w-3.5" />, color: '#1ab7ea' }
      : parsed?.provider === 'file'
        ? { label: 'Video file', icon: <FileVideo className="h-3.5 w-3.5" />, color: 'var(--color-accent-teal)' }
        : null;

  const handleInsert = () => {
    if (!isValid) return;
    // Emit standard markdown image syntax — the MDX renderer auto-detects
    // video URLs and renders an embedded player.
    const alt = title.trim() || 'Video';
    onInsert(`\n![${alt}](${url.trim()})\n`);
    setUrl('');
    setTitle('');
    onOpenChange(false);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay asChild>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
          />
        </Dialog.Overlay>
        <Dialog.Content asChild>
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            className="fixed left-1/2 top-1/2 z-50 flex max-h-[90vh] w-[92vw] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border shadow-2xl"
            style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b px-5 py-4" style={{ borderColor: 'var(--color-border)' }}>
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg" style={{ background: 'var(--color-accent-teal-bg)' }}>
                  <Film className="h-5 w-5" style={{ color: 'var(--color-accent-teal)' }} strokeWidth={1.75} />
                </div>
                <div>
                  <Dialog.Title className="text-[15px] font-bold" style={{ color: 'var(--color-text-primary)' }}>
                    Insert Video
                  </Dialog.Title>
                  <Dialog.Description className="text-[12px]" style={{ color: 'var(--color-text-tertiary)' }}>
                    YouTube, Vimeo, or a direct video file URL
                  </Dialog.Description>
                </div>
              </div>
              <Dialog.Close asChild>
                <button
                  className="rounded-md p-1.5 transition-colors hover:bg-[var(--color-surface-elevated)]"
                  style={{ color: 'var(--color-text-secondary)' }}
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </Dialog.Close>
            </div>

            {/* Body */}
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {/* URL input */}
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-tertiary)' }}>
                  Video URL
                </label>
                <input
                  type="url"
                  autoFocus
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleInsert()}
                  placeholder="https://www.youtube.com/watch?v=... or https://vimeo.com/..."
                  className="w-full rounded-md border bg-transparent px-3 py-2 font-mono text-[13px] outline-none focus:border-[var(--color-accent-teal)]"
                  style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }}
                />
                {/* Provider detection feedback */}
                {url.trim() && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-[11px]" style={{ color: isValid ? (providerBadge?.color as string) : '#f87171' }}>
                    {isValid && providerBadge ? (
                      <>
                        {providerBadge.icon}
                        {providerBadge.label} detected
                      </>
                    ) : (
                      'Unsupported URL — use YouTube, Vimeo, or a direct .mp4 / .webm link'
                    )}
                  </p>
                )}
              </div>

              {/* Optional title */}
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-tertiary)' }}>
                  Caption (optional)
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleInsert()}
                  placeholder="Getting started walkthrough"
                  className="w-full rounded-md border bg-transparent px-3 py-2 text-[13px] outline-none focus:border-[var(--color-accent-teal)]"
                  style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }}
                />
              </div>

              {/* Live preview */}
              {isValid && (
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-tertiary)' }}>
                    Preview
                  </p>
                  <div className="pointer-events-none scale-[0.99]">
                    <VideoEmbed src={url.trim()} title={title.trim() || undefined} />
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-2 border-t px-5 py-3" style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg)' }}>
              <Dialog.Close asChild>
                <button
                  className="rounded-md border px-3 py-1.5 text-[12px] font-medium transition-colors hover:bg-[var(--color-surface-elevated)]"
                  style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-secondary)' }}
                >
                  Cancel
                </button>
              </Dialog.Close>
              <button
                onClick={handleInsert}
                disabled={!isValid}
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-semibold text-white transition-colors hover:opacity-90 disabled:opacity-40"
                style={{ background: 'var(--color-accent-teal)' }}
              >
                <Check className="h-3.5 w-3.5" />
                Insert Video
              </button>
            </div>
          </motion.div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
