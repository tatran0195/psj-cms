import { Info, Lightbulb, AlertTriangle, AlertCircle, OctagonAlert } from 'lucide-react';

interface CalloutProps {
  type?: 'note' | 'tip' | 'warning' | 'important' | 'caution';
  title?: string;
  children: React.ReactNode;
}

const styles = {
  note: {
    border: 'rgba(59, 130, 246, 0.35)',
    bg: 'rgba(59, 130, 246, 0.07)',
    icon: <Info className="h-[17px] w-[17px]" strokeWidth={2} />,
    accent: '#60a5fa',
    label: 'Note',
  },
  tip: {
    border: 'rgba(20, 184, 166, 0.35)',
    bg: 'rgba(20, 184, 166, 0.07)',
    icon: <Lightbulb className="h-[17px] w-[17px]" strokeWidth={2} />,
    accent: '#2dd4bf',
    label: 'Tip',
  },
  warning: {
    border: 'rgba(245, 158, 11, 0.35)',
    bg: 'rgba(245, 158, 11, 0.07)',
    icon: <AlertTriangle className="h-[17px] w-[17px]" strokeWidth={2} />,
    accent: '#fbbf24',
    label: 'Warning',
  },
  important: {
    border: 'rgba(168, 85, 247, 0.35)',
    bg: 'rgba(168, 85, 247, 0.07)',
    icon: <AlertCircle className="h-[17px] w-[17px]" strokeWidth={2} />,
    accent: '#c084fc',
    label: 'Important',
  },
  caution: {
    border: 'rgba(239, 68, 68, 0.35)',
    bg: 'rgba(239, 68, 68, 0.07)',
    icon: <OctagonAlert className="h-[17px] w-[17px]" strokeWidth={2} />,
    accent: '#f87171',
    label: 'Caution',
  },
};

export function Callout({ type = 'note', title, children }: CalloutProps) {
  const s = styles[type];

  return (
    <div
      className="my-5 flex gap-3 rounded-lg border p-3.5"
      style={{ borderColor: s.border, background: s.bg }}
      role="note"
    >
      {/* Icon column — aligned to the first text line */}
      <span className="mt-[1px] shrink-0" style={{ color: s.accent }} aria-hidden>
        {s.icon}
      </span>

      <div className="min-w-0 flex-1">
        <p
          className="mb-1 text-[13px] font-semibold leading-[17px]"
          style={{ color: s.accent }}
        >
          {title || s.label}
        </p>
        {/* Flatten inherited MDX paragraph/list margins inside the callout */}
        <div
          className={[
            'text-[13.5px] leading-relaxed',
            '[&_p]:my-0 [&_p]:text-[13.5px] [&_p]:leading-relaxed',
            '[&_p+p]:mt-2',
            '[&_ul]:my-1.5 [&_ol]:my-1.5',
            '[&_pre]:my-2',
            '[&>*:first-child]:mt-0 [&>*:last-child]:mb-0',
          ].join(' ')}
          style={{ color: 'var(--color-text-secondary)' }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
