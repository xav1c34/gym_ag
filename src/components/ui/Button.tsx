import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '@/utils/cn';

export const buttonVariants = cva(
  'motion-interactive inline-flex items-center justify-center gap-2 rounded-[14px] font-semibold text-sm select-none cursor-pointer disabled:opacity-45 disabled:pointer-events-none px-4 min-h-[44px] min-w-[44px]',
  {
    variants: {
      variant: {
        primary:
          'bg-[var(--accent)] text-[var(--accent-contrast)] hover:brightness-95 shadow-sm',
        secondary:
          'bg-[var(--bg-secondary)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:brightness-110',
        outline:
          'bg-transparent text-[var(--text-primary)] border border-[var(--border-subtle)] hover:bg-[var(--bg-secondary)]',
        ghost:
          'bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]',
        destructive:
          'bg-[var(--error)] text-white hover:brightness-95'
      },
      size: {
        sm: 'min-h-[44px] px-3 text-xs rounded-[12px]',
        md: 'min-h-[44px] px-4 text-sm',
        lg: 'min-h-[52px] px-5 text-base rounded-[16px]',
        icon: 'min-h-[44px] min-w-[44px] p-0'
      }
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md'
    }
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
);
Button.displayName = 'Button';
