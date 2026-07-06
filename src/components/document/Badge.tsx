interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'teal' | 'blue' | 'purple' | 'amber' | 'green' | 'red';
}

const variants = {
  default: { bg: 'var(--color-surface-elevated)', color: 'var(--color-text-secondary)' },
  teal: { bg: 'rgba(20, 184, 166, 0.15)', color: '#14b8a6' },
  blue: { bg: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6' },
  purple: { bg: 'rgba(168, 85, 247, 0.15)', color: '#a855f7' },
  amber: { bg: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b' },
  green: { bg: 'rgba(16, 185, 129, 0.15)', color: '#10b981' },
  red: { bg: 'rgba(239, 68, 68, 0.15)', color: '#ef4444' },
};

export function Badge({ children, variant = 'default' }: BadgeProps) {
  const s = variants[variant];
  return (
    <span
      className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold"
      style={{ background: s.bg, color: s.color }}
    >
      {children}
    </span>
  );
}
