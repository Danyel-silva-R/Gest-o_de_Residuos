import { AuditTimeline, Confirmation } from './Confirmation';
import type { Decision, MunicipalRequest, Review } from './models';
export { AuditTimeline };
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
  const [title, description] = actions[action];
  const negative = action === 'reject' || action === 'deny';
  const required = negative || action === 'priority';
  const related =
    action === 'forward'
      ? item.earlyPickup
      : action === 'extend' || action === 'deny'
        ? item.extension
        : undefined;

  return (
    <Confirmation
      title={title}
      description={description}
      negative={negative}
      noteMode={required ? 'required' : 'optional'}
      submit={(note, signal) => review(item.id, action, note, signal)}
    >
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
    </Confirmation>
  );
}
