'use client';

import { cn } from '@/lib/utils';

interface AdminMobileCardProps {
  headerLeft?: React.ReactNode;
  headerRight?: React.ReactNode;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export default function AdminMobileCard({
  headerLeft,
  headerRight,
  title,
  subtitle,
  meta,
  actions,
  className,
}: AdminMobileCardProps) {
  return (
    <article
      className={cn('rounded-lg p-4 flex flex-col gap-3', className)}
      style={{
        background: 'var(--color-bg-surface)',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'var(--color-border)',
      }}
    >
      {(headerLeft || headerRight) && (
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
            {headerLeft}
          </div>
          {headerRight && (
            <div className="flex items-center gap-1.5 shrink-0">
              {headerRight}
            </div>
          )}
        </div>
      )}

      {(title || subtitle) && (
        <div className="flex flex-col gap-1 min-w-0">
          {title && (
            <div
              className="text-sm font-bold leading-snug break-words"
              style={{ color: 'var(--color-text-primary)' }}
            >
              {title}
            </div>
          )}
          {subtitle && (
            <div
              className="text-xs leading-relaxed break-words"
              style={{ color: 'var(--color-text-tertiary)' }}
            >
              {subtitle}
            </div>
          )}
        </div>
      )}

      {meta && (
        <div
          className="flex items-center justify-between gap-2 flex-wrap pt-2 text-xs"
          style={{
            borderTopWidth: '1px',
            borderTopStyle: 'solid',
            borderTopColor: 'var(--color-bg-tint)',
            color: 'var(--color-text-secondary)',
          }}
        >
          {meta}
        </div>
      )}

      {actions && (
        <div
          className="flex items-center justify-end gap-2 pt-2 flex-wrap"
          style={{
            borderTopWidth: '1px',
            borderTopStyle: 'solid',
            borderTopColor: 'var(--color-bg-tint)',
          }}
        >
          {actions}
        </div>
      )}
    </article>
  );
}
