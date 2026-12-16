import { PageHeader } from '@/app/layouts/PageFrame';
import { Button } from '@/shared/ui/primitives/button';
import { dateLabel } from '@/shared/ui/data-display/collection';
import { Section } from '../Section';
import { AuditTimeline, Confirmation } from '../Confirmation';
import {
  type Area,
  type EquipmentData,
  type OperationalRestriction,
  type RecordItem,
  type Visit,
  identifier,
  labels,
  names,
} from './models';
import { StatusBadge } from './Status';
const date = (v?: string) => v && dateLabel(v);
export function RestrictionInfo({ value: r }: { value: OperationalRestriction }) {
  return (
    <div className="min-w-48">
      <strong>{r.reason}</strong>
      {r.since && <p>Desde {date(r.since)}</p>}
      {r.expected && <p>Previsão · {date(r.expected)}</p>}
      {r.maintenance && <p>Manutenção · {r.maintenance}</p>}
      {r.occurrence && <p>Ocorrência · {r.occurrence}</p>}
    </div>
  );
}
export function EquipmentDetails({
  area,
  row: r,
  visit,
  history,
  municipality,
  simulate,
}: {
  area: Area;
  row: RecordItem;
  visit: Visit;
  history: boolean;
  municipality: string;
  simulate: EquipmentData['simulate'];
}) {
  const path = area + '/' + r.id;
  const title = identifier(r);
  const timeline = (
    <section className="sm-box">
      <h2>Histórico</h2>
      <AuditTimeline events={r.events} />
    </section>
  );
  return (
    <div className="sm-stack">
      <div className="sm-row justify-between">
        <PageHeader
          eyebrow={names[area] + ' · ' + municipality}
          title={title}
          description={r.description}
        />
        <Button variant="outline" onClick={() => visit(history ? path : area)}>
          {history ? 'Voltar aos detalhes' : 'Voltar à lista'}
        </Button>
      </div>
      {history ? (
        timeline
      ) : (
        <>
          <div className="sm-row">
            <StatusBadge area={area} status={r.status} />
            {r.updated && <span>Atualizado em {date(r.updated)}</span>}
          </div>
          {'code' in r ? (
            <div className="sm-split">
              <div className="sm-stack">
                <Section
                  title="Identificação e características"
                  values={{
                    'Código operacional': r.code,
                    'Número patrimonial': r.asset,
                    Capacidade: r.capacity?.toString(),
                    Unidade: r.unit,
                    Observações: r.notes,
                  }}
                />
                <Section
                  title="Contexto operacional"
                  values={{
                    Município: municipality,
                    'Último local informado': r.location?.place ?? 'Não informado',
                    'Local atualizado em': r.location?.updated,
                    Atendimento: r.service,
                    Solicitação: r.request,
                    'Previsão de retirada': date(r.pickup),
                  }}
                />
              </div>
              <div className="sm-stack">
                <Section title="Condição física" values={{ Avaliação: r.condition }} />
                <section className="sm-box sm-stack">
                  <h2>Restrições de uso</h2>
                  {r.restriction ? (
                    <RestrictionInfo value={r.restriction} />
                  ) : (
                    <p>Sem restrições informadas.</p>
                  )}
                </section>
                <Button variant="outline" onClick={() => visit(path + '/historico')}>
                  Consultar histórico
                </Button>
              </div>
            </div>
          ) : (
            <div className="sm-split">
              <Section
                title="Dados do registro"
                values={{
                  Contêiner: r.equipment,
                  Atendimento: 'service' in r ? r.service : undefined,
                  Registro: date(r.date),
                  'Previsão de conclusão': 'expected' in r ? date(r.expected) : undefined,
                  Conclusão: 'completed' in r ? date(r.completed) : undefined,
                  Responsável: r.responsible,
                  Observações: r.notes,
                }}
              />
              {timeline}
            </div>
          )}
          <div className="sm-row">
            {r.actions?.map((action) => {
              if (action === 'edit' || action === 'maintenance' || action === 'occurrence') {
                const target =
                  action === 'edit'
                    ? path + '/editar'
                    : action === 'maintenance'
                      ? 'manutencoes/novo'
                      : 'ocorrencias/novo';
                return (
                  <Button
                    variant={action === 'edit' ? 'primary' : 'outline'}
                    key={action}
                    onClick={() => visit(target, title)}
                  >
                    {labels[action]}
                  </Button>
                );
              }
              const restrictive = action === 'restrict' || action === 'withdraw';
              return (
                <Confirmation
                  key={action}
                  title={labels[action]}
                  negative={restrictive || action === 'cancel'}
                  noteMode={restrictive ? 'required' : 'optional'}
                  description="A disponibilidade e os atendimentos permanecem como informados. Nenhuma baixa patrimonial será feita."
                  submit={(_, signal) => simulate(signal)}
                >
                  <strong>{title}</strong>
                  <p>{r.description}</p>
                </Confirmation>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
