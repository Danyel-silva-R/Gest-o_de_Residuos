import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Alert, LoadingState } from '@/shared/ui/feedback/feedback';
import { Textarea } from '@/shared/ui/forms/fields';
import { Dialog } from '@/shared/ui/overlays/overlays';
import { Button } from '@/shared/ui/primitives/button';
import type { AuditEvent, ReviewResult } from './models';
export function AuditTimeline({ events }: { events?: AuditEvent[] }) {
  if (!events?.length) return <p>Sem eventos informados.</p>;
  return (
    <ol className="sm-events">
      {events.map(({ date, title, by, description, request, extra }, index) => (
        <li key={index}>
          <strong>{title}</strong>
          {(date || by) && (
            <p className="text-muted-foreground">{[date, by].filter(Boolean).join(' · ')}</p>
          )}
          {description && <p>{description}</p>}
          {request && <p>Solicitação · {request}</p>}
          {extra && <p>{extra}</p>}
        </li>
      ))}
    </ol>
  );
}

export function Confirmation({
  title,
  description,
  triggerLabel = title,
  children,
  negative = false,
  noteMode = 'none',
  beforeOpen,
  submit,
}: {
  title: string;
  description: string;
  triggerLabel?: string;
  children: ReactNode;
  negative?: boolean;
  noteMode?: 'none' | 'optional' | 'required';
  beforeOpen?: () => boolean;
  submit: (note: string, signal: AbortSignal) => Promise<ReviewResult>;
}) {
  const required = noteMode === 'required';
  const [open, show] = useState(false);
  const [state, setState] = useState<ReviewResult | 'initial' | 'pending'>('initial');
  const [note, edit] = useState('');
  const [invalid, flag] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const response = useRef<HTMLDivElement>(null);
  useEffect(() => () => pending.current?.abort(), []);
  useEffect(() => {
    if (state !== 'initial') response.current?.focus();
  }, [state]);
  function toggle(value: boolean) {
    if (value && beforeOpen && !beforeOpen()) return;
    pending.current?.abort();
    pending.current = null;
    show(value);
    setState('initial');
    flag(false);
    edit('');
  }
  async function confirm() {
    if (pending.current || state === 'success') return;
    if (required && !note.trim()) {
      flag(true);
      input.current?.focus();
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    setState('pending');
    try {
      const result = await submit(note, controller.signal);
      if (!controller.signal.aborted) setState(result);
    } catch {
      if (!controller.signal.aborted) setState('failure');
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  }
  return (
    <Dialog
      title={title}
      description={'Demonstração sem efeito real. ' + description}
      open={open}
      onOpenChange={toggle}
      trigger={<Button variant={negative ? 'outline' : 'primary'}>{triggerLabel}</Button>}
    >
      <div className="sm-stack">
        {children}
        {noteMode !== 'none' && state !== 'success' && (
          <Textarea
            ref={input}
            autoComplete="off"
            label={required ? 'Justificativa' : 'Observação'}
            required={required}
            description={required ? 'Campo obrigatório nesta demonstração.' : undefined}
            error={invalid ? 'Informe a justificativa.' : undefined}
            disabled={state === 'pending'}
            value={note}
            onChange={(e) => {
              edit(e.target.value);
              flag(false);
            }}
          />
        )}
        <div ref={response} tabIndex={-1}>
          {state === 'pending' && <LoadingState label="Processando demonstração…" />}
          {state === 'failure' && (
            <Alert
              variant="error"
              title="Falha na demonstração"
              description="Confira as informações e tente novamente."
            />
          )}
          {state === 'conflict' && (
            <Alert
              variant="warning"
              title="Conflito de atualização"
              description="O exemplo representa uma versão desatualizada. Feche e revise os dados."
            />
          )}
          {state === 'success' && (
            <Alert
              variant="success"
              title="Demonstração concluída"
              description="Nenhum registro foi alterado."
            />
          )}
        </div>
        <div className="sm-row">
          <Button variant="outline" onClick={() => toggle(false)}>
            {state === 'success' ? 'Concluir' : state === 'pending' ? 'Interromper' : 'Desistir'}
          </Button>
          {state !== 'success' && state !== 'conflict' && (
            <Button
              variant={negative ? 'destructive' : 'primary'}
              disabled={state === 'pending'}
              onClick={() => void confirm()}
            >
              {state === 'failure' ? 'Tentar novamente' : 'Confirmar demonstração'}
            </Button>
          )}
        </div>
      </div>
    </Dialog>
  );
}
