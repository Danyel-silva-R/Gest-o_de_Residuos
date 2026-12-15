import { useState } from 'react';
import { CalendarClock, Check, Clock3 } from 'lucide-react';
import { PageHeader } from '@/app/layouts/PageFrame';
import { Badge, Card } from '@/shared/ui/data-display/display';
import { Input, Select } from '@/shared/ui/forms/fields';
import { Alert, EmptyState, LoadingState } from '@/shared/ui/feedback/feedback';
import { AlertDialog, Dialog } from '@/shared/ui/overlays/overlays';
import { Button } from '@/shared/ui/primitives/button';
import { Facts, Pages, type Period, PeriodFields, Results, within } from './common';
import {
  type Action,
  type Collection,
  type Feedback,
  type Milestone,
  type ServiceRequest,
  dateLabel,
} from './models';

export const situations = [
  ['Pendente', 'Aguardando análise', 'warning'],
  ['Aprovada', 'Solicitação aprovada', 'success'],
  ['Rejeitada', 'Solicitação não aprovada', 'destructive'],
  ['Em fila', 'Aguardando disponibilidade', 'information'],
  ['Agendada', 'Atendimento programado', 'information'],
  ['Em atendimento', 'Serviço em execução', 'purple'],
  ['Concluída', 'Atendimento encerrado', 'success'],
  ['Cancelada', 'Solicitação cancelada', 'neutral'],
] as const;
export function RequestStatusBadge({ status }: { status?: string }) {
  const state = situations.find(([value]) => value === status);
  return (
    <Badge variant={state?.[2] ?? 'neutral'} title={state?.[1]}>
      {state?.[0] ?? 'Situação não informada'}
    </Badge>
  );
}
export function RequestCard({ item, open }: { item: ServiceRequest; open: (id: string) => void }) {
  return (
    <Card className="cp-stack">
      <div className="cp-row">
        <strong>{item.protocol ?? 'Solicitação'}</strong>
        <RequestStatusBadge status={item.status} />
      </div>
      <Facts
        fields={{
          Solicitada: item.created && dateLabel(item.created),
          Local: item.location,
          'Última atualização': item.updated,
          'Próxima etapa': item.next,
        }}
      />
      <div>
        <Button
          variant="outline"
          aria-label={'Ver detalhes ' + (item.protocol ?? '')}
          onClick={() => open(item.id)}
        >
          Ver detalhes
        </Button>
      </div>
    </Card>
  );
}
export function Requests({
  items,
  history = false,
  open,
  create,
}: {
  items: Collection<ServiceRequest>;
  history?: boolean;
  open: (id: string) => void;
  create: () => void;
}) {
  const [term, search] = useState('');
  const [status, filter] = useState('');
  const [period, setPeriod] = useState<Period>({ from: '', to: '' });
  const [page, change] = useState(0);
  const rows = Array.isArray(items)
    ? items.filter(
        (r) =>
          (!term || r.protocol?.toLowerCase().includes(term.trim().toLowerCase())) &&
          (!status || r.status === status) &&
          within(r.created, period),
      )
    : items;
  const size = 4;
  return (
    <>
      <PageHeader
        title={history ? 'Histórico' : 'Minhas solicitações'}
        description={
          history ? 'Consulte atendimentos anteriores.' : 'Acompanhe o atendimento de cada pedido.'
        }
      />
      <div className="cp-stack">
        {!history && (
          <div>
            <Button onClick={create}>Solicitar contêiner</Button>
          </div>
        )}
        <Card className="cp-fields">
          <Input
            label="Buscar por protocolo"
            type="search"
            value={term}
            onChange={(e) => {
              change(0);
              search(e.target.value);
            }}
          />
          <Select
            label="Situação"
            value={status}
            onChange={(e) => {
              change(0);
              filter(e.target.value);
            }}
          >
            <option value="">Todas</option>
            {situations.map(([value]) => (
              <option key={value}>{value}</option>
            ))}
          </Select>
          <PeriodFields
            period={period}
            onChange={(p) => {
              change(0);
              setPeriod(p);
            }}
          />
        </Card>
        <Results items={rows} empty="Nenhuma solicitação encontrada">
          {(list) => (
            <>
              <div className="cp-grid">
                {list.slice(page * size, page * size + size).map((item) => (
                  <RequestCard key={item.id} item={item} open={open} />
                ))}
              </div>
              <Pages page={page} count={Math.ceil(list.length / size)} change={change} />
            </>
          )}
        </Results>
      </div>
    </>
  );
}
export function RequestTimeline({ events = [] }: { events?: Milestone[] }) {
  if (!events.length)
    return (
      <EmptyState title="Sem atualizações" description="O histórico ainda não foi informado." />
    );
  return (
    <ol className="cp-timeline">
      {events.map(({ phase, title, date, details }, index) => {
        const [Icon, label] =
          phase === 'past'
            ? ([Check, 'Concluído'] as const)
            : phase === 'current'
              ? ([Clock3, 'Atual'] as const)
              : ([CalendarClock, 'Próximo'] as const);
        return (
          <li key={index} aria-current={phase === 'current' ? 'step' : undefined}>
            <Icon aria-hidden />
            <div>
              <small>
                {label}
                {date && ' · ' + date}
              </small>
              <p>
                <strong>{title}</strong>
              </p>
              {details && <p>{details}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
const actionText = {
  extend: [
    'Solicitar prorrogação',
    'A Secretaria avaliará o pedido de mais tempo. A previsão de retirada permanece a mesma até a confirmação.',
  ],
  collect: [
    'Solicitar retirada antecipada',
    'A Secretaria avaliará se é possível antecipar a coleta. A data atual não muda automaticamente.',
  ],
  cancel: [
    'Solicitar cancelamento',
    'Se a Secretaria aceitar o cancelamento, o atendimento será encerrado.',
  ],
} as const;
function ActionPrompt({ action, confirm }: { action: Action; confirm: () => void }) {
  const [open, setOpen] = useState(false);
  const [title, description] = actionText[action];
  const shared = {
    title,
    description: 'Demonstração sem envio. ' + description,
    trigger: <Button variant={action === 'cancel' ? 'outline' : 'secondary'}>{title}</Button>,
  };
  return action === 'cancel' ? (
    <AlertDialog {...shared} onConfirm={confirm} confirmLabel="Simular cancelamento" />
  ) : (
    <Dialog {...shared} open={open} onOpenChange={setOpen}>
      <div className="cp-row">
        <Button variant="outline" onClick={() => setOpen(false)}>
          Desistir
        </Button>
        <Button
          onClick={() => {
            setOpen(false);
            confirm();
          }}
        >
          Confirmar demonstração
        </Button>
      </div>
    </Dialog>
  );
}
export function RequestActions({
  actions,
  onAction,
  feedback,
}: {
  actions: Action[];
  onAction: (action: Action) => void;
  feedback?: Feedback;
}) {
  return (
    <div className="cp-stack">
      {feedback === 'processing' ? (
        <LoadingState label="Demonstração em processamento…" />
      ) : (
        <div className="cp-row">
          {actions.map((action) => (
            <ActionPrompt key={action} action={action} confirm={() => onAction(action)} />
          ))}
        </div>
      )}
      {feedback === 'failure' && (
        <Alert
          variant="error"
          title="Falha demonstrativa"
          description="Nenhum pedido foi enviado."
        />
      )}
      {feedback === 'success' && (
        <Alert
          variant="success"
          title="Demonstração concluída"
          description="Nenhuma alteração foi feita no atendimento."
        />
      )}
    </div>
  );
}
export function Details({
  item,
  onAction,
  feedback,
}: {
  item: ServiceRequest;
  onAction: (action: Action) => void;
  feedback?: Feedback;
}) {
  return (
    <>
      <PageHeader title="Detalhes da solicitação" description={item.protocol} />
      <div className="cp-grid">
        <Card className="cp-stack">
          <div>
            <RequestStatusBadge status={item.status} />
          </div>
          <Facts
            fields={{
              'Data da solicitação': item.created && dateLabel(item.created),
              Local: item.location,
              Descrição: item.description,
              'Informações complementares': item.notes,
              'Última atualização': item.updated,
              'Próxima etapa': item.next,
              'Previsão de entrega': item.plannedDelivery,
              'Previsão de retirada': item.plannedPickup,
              'Entrega realizada': item.delivery,
              'Retirada realizada': item.pickup,
            }}
          />
          {!!item.actions?.length && (
            <RequestActions actions={item.actions} onAction={onAction} feedback={feedback} />
          )}
        </Card>
        <Card className="cp-stack">
          <h2>Histórico de atualizações</h2>
          <RequestTimeline events={item.events} />
        </Card>
      </div>
    </>
  );
}
