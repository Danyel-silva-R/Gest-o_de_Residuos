import { CircleAlert, CircleCheck, Info, LoaderCircle, TriangleAlert, X } from 'lucide-react';
import { Toast as Notice } from 'radix-ui';
import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/utils';
import { Button, IconButton } from '../primitives/button';

const tones = {
  information: [Info, 'text-information'],
  success: [CircleCheck, 'text-success'],
  warning: [TriangleAlert, 'text-warning'],
  error: [CircleAlert, 'text-danger-ink'],
} as const;
type Message = { variant?: keyof typeof tones; title: string; description: string };
function Mark({ variant = 'information' }: Pick<Message, 'variant'>) {
  const [Icon, color] = tones[variant];
  return <Icon aria-hidden="true" className={cn('mt-1', color)} />;
}
const box = 'flex items-start gap-3 rounded-xl border border-input bg-surface p-4 text-foreground';
export function Alert({ variant, title, description }: Message) {
  return (
    <div role={variant === 'error' ? 'alert' : 'status'} className={box}>
      <Mark variant={variant} />
      <div>
        <strong>{title}</strong>
        <p>{description}</p>
      </div>
    </div>
  );
}
export function Toast({
  open,
  onOpenChange,
  variant,
  title,
  description,
}: Message & { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Notice.Provider label="Aviso" duration={8000}>
      <Notice.Root className={box} open={open} onOpenChange={onOpenChange}>
        <Mark variant={variant} />
        <div className="min-w-0 grow">
          <Notice.Title className="font-semibold">{title}</Notice.Title>
          <Notice.Description>{description}</Notice.Description>
        </div>
        <Notice.Close asChild>
          <IconButton label="Fechar aviso" variant="ghost">
            <X />
          </IconButton>
        </Notice.Close>
      </Notice.Root>
      <Notice.Viewport label="Notificações ({hotkey})" className="ui-toast" />
    </Notice.Provider>
  );
}
export function Spinner() {
  return <LoaderCircle className="animate-spin" aria-hidden="true" />;
}
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('h-5 animate-pulse rounded-lg bg-secondary', className)}
    />
  );
}
export function Progress({ label, value }: { label: string; value: number }) {
  const percent = Math.max(0, Math.min(100, value));
  return (
    <label className="grid gap-2">
      {label} · {percent}%<progress className="w-full" max={100} value={percent} />
    </label>
  );
}
export function LoadingState({ label = 'Carregando…' }: { label?: string }) {
  return (
    <div className="flex items-center gap-2" role="status">
      <Spinner />
      {label}
    </div>
  );
}
export function EmptyState({
  title,
  description,
  icon,
  action,
}: {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="grid justify-items-center gap-3 p-4 text-center">
      {icon && <span aria-hidden="true">{icon}</span>}
      <strong className="text-card">{title}</strong>
      <p>{description}</p>
      {action}
    </div>
  );
}
export function ErrorState({
  title,
  message,
  onRetry,
}: {
  title: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="grid justify-items-start gap-3">
      <Alert variant="error" title={title} description={message} />
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          Tentar novamente
        </Button>
      )}
    </div>
  );
}
