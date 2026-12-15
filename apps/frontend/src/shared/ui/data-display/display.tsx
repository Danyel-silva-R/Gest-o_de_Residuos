import { type VariantProps, cva } from 'class-variance-authority';
import { Avatar as Picture } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/utils';

export function Card({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="card"
      className={cn(
        'min-w-0 rounded-xl border border-border bg-surface p-5 text-foreground shadow-card',
        className,
      )}
      {...props}
    />
  );
}
export function Separator({ className, ...props }: ComponentProps<'hr'>) {
  return <hr className={cn('border-border', className)} {...props} />;
}
const badge = cva(
  'inline-flex max-w-full items-center gap-1 rounded-full border px-3 py-1 text-caption font-semibold',
  {
    variants: {
      variant: {
        default: 'border-primary bg-primary text-primary-foreground',
        secondary: 'border-secondary bg-secondary text-secondary-foreground',
        outline: 'border-input bg-surface text-foreground',
        success: 'bg-surface text-success',
        warning: 'bg-surface text-warning',
        destructive: 'bg-surface text-danger-ink',
        information: 'bg-surface text-information',
        purple: 'bg-surface text-purple',
        neutral: 'bg-surface text-muted-foreground',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);
export function Badge({
  className,
  variant,
  ...props
}: ComponentProps<'span'> & VariantProps<typeof badge>) {
  return <span className={cn(badge({ variant }), className)} {...props} />;
}
export function Avatar({ name, src }: { name: string; src?: string }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase();
  return (
    <Picture.Root
      className="inline-grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-accent font-semibold text-accent-foreground"
      role="img"
      aria-label={name}
    >
      {src && <Picture.Image className="size-full object-cover" src={src} alt="" />}
      <Picture.Fallback aria-hidden="true">{initials}</Picture.Fallback>
    </Picture.Root>
  );
}
