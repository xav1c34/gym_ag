import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '@/utils/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium leading-tight whitespace-nowrap',
  {
    variants: {
      variant: {
        default: 'bg-[var(--bg-secondary)] text-[var(--text-primary)] border border-[var(--border-subtle)]',
        accent: 'bg-[var(--accent-muted)] text-[var(--accent-text)] border border-[var(--accent)]/30',
        warning: 'bg-[var(--warning-muted)] text-[var(--warning)] border border-[var(--warning)]/30',
        error: 'bg-[var(--error-muted)] text-[var(--error)] border border-[var(--error)]/30',
        muted: 'bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
      }
    },
    defaultVariants: {
      variant: 'default'
    }
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
