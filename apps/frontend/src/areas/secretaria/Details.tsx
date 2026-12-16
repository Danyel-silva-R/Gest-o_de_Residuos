import { PageHeader } from '@/app/layouts/PageFrame';
import { RequestStatusBadge } from '@/shared/requests/status';
import { dateLabel } from '@/shared/ui/data-display/collection';
import { Button } from '@/shared/ui/primitives/button';
import { AuditTimeline, ReviewDialog } from './Review';
import type { Decision, MunicipalRequest, Operation, Review, View, Visit } from './models';

function Section({ title, values }: { title: string; values: Record<string, string | undefined> }) {
  const fields = Object.entries(values).filter(([, v]) => v);
  return fields.length ? (
    <section className="sm-box">
      <h2>{title}</h2>
      <dl className="sm-values">
        {fields.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  ) : null;
}
export function Details({
  item: r,
  municipality,
  review,
  visit,
  section,
}: {
  item: MunicipalRequest;
  municipality: string;
  review: Review;
  visit: Visit;
  section?: 'history' | 'review';
}) {
  const allowed = r.actions;
  const decisions = allowed.filter(
    (key): key is Decision => key !== 'details' && key !== 'history' && key !== 'queue',
  );
  const audit = allowed.includes('history') && (
    <section className="sm-box">
      <h2>Histórico de alterações</h2>
      <AuditTimeline events={r.events} />
    </section>
  );
  const operations: [View, string, Operation | undefined][] = [
    ['prorrogacoes', 'Prorrogação', r.extension],
    ['retiradas', 'Retirada antecipada', r.earlyPickup],
    ['cancelamentos', 'Cancelamento', r.cancellation],
  ];
  return (
    <>
      <PageHeader
        title={'Solicitação ' + r.protocol}
        description={
          'Recebida em ' + dateLabel(r.created) + (r.updated ? ' · Atualizada em ' + r.updated : '')
        }
      />
      <div className="sm-stack">
        <div className="sm-row">
          <RequestStatusBadge status={r.status} />
          {allowed.includes('queue') && (
            <Button variant="outline" onClick={() => visit('fila')}>
              Consultar fila
            </Button>
          )}
        </div>
        {section === 'history' && audit}
        <div className="sm-split">
          <div className="sm-stack">
            <Section title="Solicitante" values={{ Nome: r.applicant, Contato: r.contact }} />
            <Section
              title="Local do atendimento"
              values={{
                Município: municipality,
                Bairro: r.district,
                Logradouro: r.street,
                Número: r.number,
                Complemento: r.extra,
                Referência: r.landmark,
              }}
            />
            <Section
              title="Pedido"
              values={{
                Descrição: r.description,
                Observações: r.notes,
                'Informações complementares': r.additional,
              }}
            />
            <Section
              title="Atendimento"
              values={{
                Contêiner: r.container,
                'Previsão de entrega': r.plannedDelivery,
                'Previsão de retirada': r.plannedPickup,
                'Entrega efetiva': r.delivery,
                'Retirada efetiva': r.pickup,
              }}
            />
            {r.queue && (
              <Section
                title="Fila de atendimento"
                values={{
                  Entrada: dateLabel(r.queue.entered),
                  Posição: r.queue.position?.toString(),
                  Espera: r.queue.waiting,
                  Prioridade: r.queue.priority,
                  Contexto: r.queue.context,
                }}
              />
            )}
            {operations.map(
              ([key, title, op]) =>
                op && (
                  <div key={key}>
                    <Section
                      title={title}
                      values={{
                        Protocolo: op.reference,
                        Data: dateLabel(op.date),
                        Situação: op.state,
                        Justificativa: op.reason,
                        'Prazo solicitado': op === r.extension ? r.extension?.requested : undefined,
                        'Situação anterior':
                          op === r.cancellation ? r.cancellation?.previous : undefined,
                        'Efeitos informados':
                          op === r.cancellation ? r.cancellation?.effects : undefined,
                      }}
                    />
                    {allowed.includes('history') && op.events?.length ? (
                      <AuditTimeline events={op.events} />
                    ) : null}
                  </div>
                ),
            )}
          </div>
          <div className="sm-stack">
            {decisions.length > 0 && (
              <section className="sm-box sm-stack">
                <h2>Análise</h2>
                {decisions.map((action) => (
                  <ReviewDialog key={action} item={r} action={action} review={review} />
                ))}
              </section>
            )}
            {section !== 'history' && audit}
          </div>
        </div>
      </div>
    </>
  );
}
