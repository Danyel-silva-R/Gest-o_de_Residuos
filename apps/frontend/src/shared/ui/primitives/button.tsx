import { type VariantProps, cva } from 'class-variance-authority';
import { LoaderCircle } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/utils';

export const buttonVariants = cva(
  'inline-flex min-w-11 min-h-11 max-w-full items-center justify-center gap-2 rounded-lg border border-transparent text-button enabled:active:translate-y-px enabled:active:underline disabled:cursor-not-allowed disabled:border-dashed disabled:border-input disabled:bg-secondary disabled:text-disabled',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-primary-foreground enabled:hover:bg-primary-hover',
        secondary: 'bg-secondary text-secondary-foreground enabled:hover:underline',
        outline:
          'bg-surface border-input text-foreground enabled:hover:bg-accent enabled:hover:text-accent-foreground',
        ghost: 'text-foreground enabled:hover:bg-accent enabled:hover:text-accent-foreground',
        destructive: 'bg-destructive text-destructive-foreground enabled:hover:underline',
        link: 'text-primary underline underline-offset-4 enabled:hover:decoration-2',
      },
      size: {
        sm: 'px-3 py-1 text-caption',
        md: 'px-4 py-2',
        lg: 'px-5 py-3 text-card',
        icon: 'p-2',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);
type Props = ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { loading?: boolean };
export function Button({
  variant,
  size,
  loading = false,
  type = 'button',
  className,
  disabled,
  children,
  ...props
}: Props) {
  return (
    <button
      data-slot="button"
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {loading && <LoaderCircle className="animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
export function IconButton({ label, children, ...props }: Omit<Props, 'size'> & { label: string }) {
  return (
    <Button {...props} size="icon" aria-label={label}>
      <span aria-hidden="true">{children}</span>
    </Button>
  );
}
