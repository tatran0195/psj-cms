import { useState, useMemo } from 'react';
import { Play, Film, ExternalLink } from 'lucide-react';

// ─── URL parsing ─────────────────────────────────────────────────────────────

export type VideoProvider = 'youtube' | 'vimeo' | 'file' | 'unknown';

export interface ParsedVideo {
  provider: VideoProvider;
  id?: string;
  embedUrl?: string;
  originalUrl: string;
  thumbnail?: string;
}

export function parseVideoUrl(url: string): ParsedVideo {
  // YouTube: youtube.com/watch?v=ID, youtu.be/ID, youtube.com/embed/ID, youtube.com/shorts/ID
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,16})/i
  );
  if (ytMatch) {
    const id = ytMatch[1];
    return {
      provider: 'youtube',
      id,
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
      originalUrl: url,
      thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    };
  }

  // Vimeo: vimeo.com/12345678, player.vimeo.com/video/12345678
  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d{6,12})/i);
  if (vimeoMatch) {
    const id = vimeoMatch[1];
    return {
      provider: 'vimeo',
      id,
      embedUrl: `https://player.vimeo.com/video/${id}`,
      originalUrl: url,
    };
  }

  // Direct video file (.mp4, .webm, .ogg, .mov) or data URI
  if (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url) || url.startsWith('data:video/')) {
    return { provider: 'file', embedUrl: url, originalUrl: url };
  }

  return { provider: 'unknown', originalUrl: url };
}

export function isVideoUrl(url: string): boolean {
  return parseVideoUrl(url).provider !== 'unknown';
}

// ─── Component ───────────────────────────────────────────────────────────────

interface VideoEmbedProps {
  src: string;
  title?: string;
  /** Autoplay after the click-to-load facade (embeds only) */
  autoplay?: boolean;
}

export function VideoEmbed({ src, title }: VideoEmbedProps) {
  const parsed = useMemo(() => parseVideoUrl(src), [src]);
  const [activated, setActivated] = useState(false);

  // Unknown URL — render a safe external link card instead of a broken frame
  if (parsed.provider === 'unknown') {
    return (
      <a
        href={src}
        target="_blank"
        rel="noopener noreferrer"
        className="my-6 flex items-center gap-3 rounded-lg border p-4 transition-colors hover:border-[var(--color-accent-teal)]/50"
        style={{ borderColor: 'var(--color-border)', background: 'var(--color-surface)' }}
      >
        <Film className="h-5 w-5 shrink-0" style={{ color: 'var(--color-accent-teal)' }} />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold" style={{ color: 'var(--color-text-primary)' }}>
            {title || 'External video'}
          </p>
          <p className="truncate font-mono text-[11px]" style={{ color: 'var(--color-text-tertiary)' }}>{src}</p>
        </div>
        <ExternalLink className="h-4 w-4 shrink-0" style={{ color: 'var(--color-text-tertiary)' }} />
      </a>
    );
  }

  // Direct file — native <video> player (works offline with SQLite blob data URIs)
  if (parsed.provider === 'file') {
    return (
      <figure className="my-6">
        <div
          className="overflow-hidden rounded-lg border"
          style={{ borderColor: 'var(--color-border)', background: '#000' }}
        >
          <video
            src={parsed.embedUrl}
            controls
            preload="metadata"
            playsInline
            className="aspect-video w-full"
            aria-label={title || 'Video'}
          >
            Your browser does not support embedded videos.
            <a href={parsed.embedUrl}>Download the video</a> instead.
          </video>
        </div>
        {title && (
          <figcaption className="mt-2 text-center text-[12px]" style={{ color: 'var(--color-text-tertiary)' }}>
            {title}
          </figcaption>
        )}
      </figure>
    );
  }

  // YouTube / Vimeo — privacy-friendly click-to-load facade, then iframe
  const providerLabel = parsed.provider === 'youtube' ? 'YouTube' : 'Vimeo';

  return (
    <figure className="my-6">
      <div
        className="relative overflow-hidden rounded-lg border"
        style={{ borderColor: 'var(--color-border)', background: '#000' }}
      >
        {activated ? (
          <iframe
            src={`${parsed.embedUrl}?autoplay=1`}
            title={title || `${providerLabel} video`}
            className="aspect-video w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
            loading="lazy"
          />
        ) : (
          <button
            onClick={() => setActivated(true)}
            className="group relative block aspect-video w-full cursor-pointer"
            aria-label={`Play ${title || `${providerLabel} video`}`}
          >
            {/* Thumbnail (YouTube provides one; Vimeo falls back to gradient) */}
            {parsed.thumbnail ? (
              <img
                src={parsed.thumbnail}
                alt=""
                className="absolute inset-0 h-full w-full object-cover opacity-80 transition-opacity group-hover:opacity-60"
                loading="lazy"
              />
            ) : (
              <div
                className="absolute inset-0"
                style={{ background: 'linear-gradient(135deg, #0f172a, #1e3a5f)' }}
              />
            )}

            {/* Play button */}
            <span className="absolute inset-0 flex items-center justify-center">
              <span
                className="flex h-16 w-16 items-center justify-center rounded-full shadow-2xl transition-transform group-hover:scale-110"
                style={{ background: parsed.provider === 'youtube' ? '#ff0000' : '#1ab7ea' }}
              >
                <Play className="ml-1 h-7 w-7 fill-white text-white" />
              </span>
            </span>

            {/* Provider badge */}
            <span
              className="absolute bottom-3 left-3 rounded-md px-2 py-1 text-[11px] font-semibold text-white backdrop-blur"
              style={{ background: 'rgba(0,0,0,0.6)' }}
            >
              ▶ {providerLabel}
            </span>
          </button>
        )}
      </div>
      {title && (
        <figcaption className="mt-2 text-center text-[12px]" style={{ color: 'var(--color-text-tertiary)' }}>
          {title}
        </figcaption>
      )}
    </figure>
  );
}
