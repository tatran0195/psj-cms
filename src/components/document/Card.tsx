import { ArrowRight } from 'lucide-react';

interface CardProps {
  href?: string;
  title: string;
  description?: string;
  icon?: React.ReactNode;
  children?: React.ReactNode;
}

interface CardGridProps {
  columns?: 2 | 3 | 4;
  children: React.ReactNode;
}

export function CardGrid({ columns = 2, children }: CardGridProps) {
  const gridCols = columns === 3 ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' :
                    columns === 4 ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4' :
                    'grid-cols-1 sm:grid-cols-2';
  return <div className={`my-5 grid gap-3 ${gridCols}`}>{children}</div>;
}

export function Card({ href, title, description, icon, children }: CardProps) {
  const isExternal = href?.startsWith('http');
  const Tag = href ? 'a' : 'div';

  return (
    <Tag
      href={href}
      className={cn(
        'group relative flex flex-col rounded-lg border p-4 transition-all',
        href && 'hover:border-[var(--color-accent-teal)]/50 hover:shadow-md cursor-pointer'
      )}
      style={{ borderColor: 'var(--color-border)', background: 'var(--color-surface)' }}
      {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      <div className="mb-2 flex items-center gap-2">
        {icon && (
          <div className="flex h-8 w-8 items-center justify-center rounded-md" style={{ background: 'var(--color-accent-teal-bg)', color: 'var(--color-accent-teal)' }}>
            {icon}
          </div>
        )}
        <span className="flex-1 text-[14px] font-semibold" style={{ color: 'var(--color-text-primary)' }}>
          {title}
        </span>
        {href && (
          <ArrowRight className="h-4 w-4 opacity-0 transition-all group-hover:opacity-100 group-hover:translate-x-0.5" style={{ color: 'var(--color-accent-teal)' }} />
        )}
      </div>
      {description && (
        <p className="text-[13px] leading-relaxed" style={{ color: 'var(--color-text-tertiary)' }}>
          {description}
        </p>
      )}
      {children}
    </Tag>
  );
}

function cn(...classes: (string | boolean | undefined | null)[]) {
  return classes.filter(Boolean).join(' ');
}
