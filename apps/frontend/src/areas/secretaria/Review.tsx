import { useEffect, useRef, useState } from 'react';
import { Alert, LoadingState } from '@/shared/ui/feedback/feedback';
import { Textarea } from '@/shared/ui/forms/fields';
import { Dialog } from '@/shared/ui/overlays/overlays';
import { Button } from '@/shared/ui/primitives/button';
import type { AuditEvent, Decision, MunicipalRequest, Review, ReviewResult } from './models';

export function AuditTimeline({ events }: { events?: AuditEvent[] }) {
  if (!events?.length) return <p>Sem eventos informados.</p>;
  return (
    <ol className="sm-events">
      {events.map(({ date, title, by, description }, index) => (
        <li key={index}>
          <strong>{title}</strong>
          {(date || by) && (
            <p className="text-muted-foreground">{[date, by].filter(Boolean).join(' · ')}</p>
          )}
          {description && <p>{description}</p>}
        </li>
      ))}
    </ol>
  );
}
const actions = {
  approve: [
    'Aprovar solicitação',
    'A aprovação não reserva contêiner, agenda entrega ou define posição na fila.',
  ],
  reject: [
    'Rejeitar solicitação',
    'A rejeição indicaria que o pedido não foi aprovado. Nenhuma notificação será enviada.',
  ],
  priority: [
    'Analisar prioridade',
    'Registre o contexto da avaliação. A ordem da fila não será alterada.',
  ],
  extend: [
    'Aprovar prorrogação',
    'A análise não altera a previsão de retirada. A elegibilidade depende da Secretaria.',
  ],
  deny: ['Rejeitar prorrogação', 'O prazo informado não muda. Nenhuma notificação será enviada.'],
  forward: [
    'Encaminhar retirada',
    'O encaminhamento não registra a retirada física nem libera o equipamento.',
  ],
} as const;
export function ReviewDialog({
  item,
  action,
  review,
}: {
  item: MunicipalRequest;
  action: Decision;
  review: Review;
}) {
  const [open, show] = useState(false);
  const [state, setState] = useState<ReviewResult | 'initial' | 'pending'>('initial');
  const [note, edit] = useState('');
  const [invalid, flag] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const response = useRef<HTMLDivElement>(null);
  const [title, description] = actions[action];
  const negative = action === 'reject' || action === 'deny';
  const required = negative || action === 'priority';
  const related =
    action === 'forward'
      ? item.earlyPickup
      : action === 'extend' || action === 'deny'
        ? item.extension
        : undefined;
  useEffect(() => () => pending.current?.abort(), []);
  useEffect(() => {
    if (state !== 'initial') response.current?.focus();
  }, [state]);
  function toggle(value: boolean) {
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
      const result = await review(item.id, action, note, controller.signal);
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
      trigger={<Button variant={negative ? 'outline' : 'primary'}>{title}</Button>}
    >
      <div className="sm-stack">
        <div>
          <strong>
            {item.protocol} · {item.district}
          </strong>
          <p>{item.description}</p>
          {related && (
            <p>
              {related.reference} · {related.reason}
            </p>
          )}
          {action === 'priority' && (
            <>
              <p>Prioridade atual · {item.queue?.priority ?? 'Não informada'}</p>
              <p>{item.queue?.context}</p>
              <AuditTimeline events={item.queue?.events} />
            </>
          )}
        </div>
        {state !== 'success' && (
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
              description="O exemplo representa uma versão desatualizada. Feche e revise o pedido."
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
