import { useState } from 'react';
import { ArrowRight, FilterX } from 'lucide-react';
import { PageHeader } from '@/app/layouts/PageFrame';
import { RequestStatusBadge, situations } from '@/shared/requests/status';
import { type Column, DataTable } from '@/shared/ui/data-display/DataTable';
import {
  type Collection,
  type Period,
  PeriodFields,
  dateLabel,
  within,
} from '@/shared/ui/data-display/collection';
import { Input, Select } from '@/shared/ui/forms/fields';
import { DropdownMenu } from '@/shared/ui/navigation/navigation';
import { Button } from '@/shared/ui/primitives/button';
import {
  type Open,
  type OperationalSummary,
  type MunicipalRequest as Row,
  type View,
  type Visit,
  titles,
} from './models';

function Actions({ item, open }: { item: Row; open: Open }) {
  const items = [];
  if (item.actions.includes('details'))
    items.push({ label: 'Ver detalhes', onSelect: () => open(item) });
  if (item.actions.some((a) => !['details', 'history', 'queue'].includes(a)))
    items.push({ label: 'Analisar', onSelect: () => open(item, 'review') });
  if (item.actions.includes('history'))
    items.push({ label: 'Consultar histórico', onSelect: () => open(item, 'history') });
  return items.length ? <DropdownMenu label="Ações" items={items} /> : <span>Sem ações</span>;
}
function columns(view: View | 'recent', open: Open): Column<Row>[] {
  const queue = view === 'fila';
  const protocol: Column<Row> = {
    label: 'Protocolo',
    cell: (r) =>
      r.actions.includes('details') ? (
        <button className="text-link" onClick={() => open(r)}>
          {r.protocol}
        </button>
      ) : (
        r.protocol
      ),
    sort: queue ? undefined : (r) => r.protocol,
  };
  const district: Column<Row> = { label: 'Bairro', cell: (r) => r.district };
  const created: Column<Row> = {
    label: 'Solicitada em',
    cell: (r) => dateLabel(r.created),
    sort: (r) => r.created,
  };
  const status: Column<Row> = {
    label: 'Situação',
    cell: (r) => <RequestStatusBadge status={r.status} />,
  };
  const actions: Column<Row> = { label: 'Ações', cell: (r) => <Actions item={r} open={open} /> };
  const container: Column<Row> = { label: 'Contêiner', cell: (r) => r.container };
  const service: Column<Row>[] = [
    { label: 'Entrega efetiva', cell: (r) => r.delivery },
    { label: 'Retirada prevista', cell: (r) => r.plannedPickup },
  ];
  if (view === 'recent') return [protocol, district, created, status];
  if (view === 'fila')
    return [
      protocol,
      { label: 'Posição', cell: (r) => r.queue?.position },
      district,
      { label: 'Entrada', cell: (r) => r.queue && dateLabel(r.queue.entered) },
      { label: 'Espera', cell: (r) => r.queue?.waiting },
      { label: 'Prioridade', cell: (r) => r.queue?.priority ?? 'Não informada' },
      status,
      actions,
    ];
  if (view === 'em-atendimento')
    return [
      protocol,
      district,
      container,
      ...service,
      status,
      {
        label: 'Pedidos relacionados',
        cell: (r) =>
          [r.extension?.reference, r.earlyPickup?.reference].filter(Boolean).join(' · ') ||
          undefined,
      },
      actions,
    ];
  if (view === 'prorrogacoes')
    return [
      protocol,
      { label: 'Prorrogação', cell: (r) => r.extension?.reference },
      ...service,
      { label: 'Prazo solicitado', cell: (r) => r.extension?.requested },
      { label: 'Justificativa', cell: (r) => r.extension?.reason },
      { label: 'Situação do pedido', cell: (r) => r.extension?.state },
      actions,
    ];
  if (view === 'retiradas')
    return [
      protocol,
      district,
      container,
      { label: 'Retirada', cell: (r) => r.earlyPickup?.reference },
      { label: 'Data', cell: (r) => r.earlyPickup && dateLabel(r.earlyPickup.date) },
      { label: 'Informações', cell: (r) => r.earlyPickup?.reason },
      { label: 'Situação do pedido', cell: (r) => r.earlyPickup?.state },
      actions,
    ];
  if (view === 'cancelamentos')
    return [
      protocol,
      { label: 'Pedido', cell: (r) => r.cancellation?.reference },
      { label: 'Data', cell: (r) => r.cancellation && dateLabel(r.cancellation.date) },
      { label: 'Situação anterior', cell: (r) => r.cancellation?.previous },
      { label: 'Justificativa', cell: (r) => r.cancellation?.reason },
      { label: 'Efeitos informados', cell: (r) => r.cancellation?.effects },
      actions,
    ];
  return [
    protocol,
    district,
    created,
    status,
    { label: 'Última atualização', cell: (r) => r.updated },
    actions,
  ];
}

export function Overview({
  summary,
  visit,
  open,
}: {
  summary: OperationalSummary;
  visit: Visit;
  open: Open;
}) {
  return (
    <>
      <PageHeader
        title="Visão geral"
        description={summary.updated ? 'Última atualização · ' + summary.updated : undefined}
      />
      <div className="sm-stack">
        {summary.metrics.length > 0 && (
          <div className="sm-metrics">
            {summary.metrics.map((m) => (
              <button key={m.label} onClick={() => visit(m.view, m.status)}>
                <span>{m.label}</span>
                <strong>{m.value}</strong>
                <ArrowRight aria-hidden size={18} />
              </button>
            ))}
          </div>
        )}
        <div className="sm-row">
          <Button onClick={() => visit('solicitacoes')}>Consultar solicitações</Button>
          <Button variant="outline" onClick={() => visit('fila')}>
            Consultar fila
          </Button>
          <Button variant="outline" onClick={() => visit('em-atendimento')}>
            Ver atendimentos
          </Button>
        </div>
        <h2>Solicitações recentes</h2>
        <DataTable
          title="Solicitações recentes"
          columns={columns('recent', open)}
          rows={summary.recent}
          empty="Nenhuma solicitação recente"
        />
        {!!summary.tasks.length && (
          <section className="sm-box">
            <h2>Pendências operacionais</h2>
            {summary.tasks.map((t) => (
              <div key={t.label}>
                <button className="text-link" onClick={() => visit(t.view)}>
                  {t.label}
                  <ArrowRight aria-hidden size={16} />
                </button>
              </div>
            ))}
          </section>
        )}
      </div>
    </>
  );
}
const blank = { term: '', status: '', district: '', priority: '', from: '', to: '' };
function options(list: (string | undefined)[]) {
  return [...new Set(list.filter(Boolean))].map((value) => <option key={value}>{value}</option>);
}
function dateFor(row: Row, view: View) {
  switch (view) {
    case 'fila':
      return row.queue?.entered;
    case 'prorrogacoes':
      return row.extension?.date;
    case 'retiradas':
      return row.earlyPickup?.date;
    case 'cancelamentos':
      return row.cancellation?.date;
    default:
      return row.created;
  }
}
export function Listing({
  view,
  rows,
  open,
  initialStatus = '',
}: {
  view: View;
  rows: Collection<Row>;
  open: Open;
  initialStatus?: string;
}) {
  const [filters, set] = useState({ ...blank, status: initialStatus });
  const { term, status, district, priority, from, to } = filters;
  const list = Array.isArray(rows) ? rows : [];
  const active = [
    term,
    status,
    district,
    priority,
    from && 'De ' + dateLabel(from),
    to && 'Até ' + dateLabel(to),
  ].filter(Boolean);
  const filtered = Array.isArray(rows)
    ? rows.filter(
        (r) =>
          r.protocol.toLowerCase().includes(term.trim().toLowerCase()) &&
          (!district || r.district === district) &&
          (!status || r.status === status) &&
          (!priority || r.queue?.priority === priority) &&
          within(dateFor(r, view), filters),
      )
    : rows;
  const queue = view === 'fila';
  return (
    <>
      <PageHeader
        title={titles[view]}
        description={
          queue
            ? 'Ordem recebida da Secretaria. Filtre pela data de entrada.'
            : view === 'historico'
              ? 'Consulte os registros anteriores pela data da solicitação.'
              : 'Consulte os pedidos do município. Os filtros e a ordenação se aplicam apenas aos exemplos.'
        }
      />
      <div className="sm-stack">
        <div className="sm-box sm-filters">
          <Input
            label="Protocolo"
            type="search"
            placeholder="Buscar protocolo"
            value={term}
            onChange={(e) => set({ ...filters, term: e.target.value })}
          />
          <Select
            label="Bairro"
            value={district}
            onChange={(e) => set({ ...filters, district: e.target.value })}
          >
            <option value="">Todos</option>
            {options(list.map((r) => r.district))}
          </Select>
          <Select
            label="Situação da solicitação"
            value={status}
            onChange={(e) => set({ ...filters, status: e.target.value })}
          >
            <option value="">Todas</option>
            {options(situations.map(([value]) => value))}
          </Select>
          {queue && (
            <Select
              label="Prioridade"
              value={priority}
              onChange={(e) => set({ ...filters, priority: e.target.value })}
            >
              <option value="">Todas</option>
              {options(list.map((r) => r.queue?.priority))}
            </Select>
          )}
          <PeriodFields period={{ from, to }} onChange={(p: Period) => set({ ...filters, ...p })} />
        </div>
        <div className="sm-row">
          {Array.isArray(filtered) && <strong role="status">Resultados · {filtered.length}</strong>}
          {active.length > 0 && <span>Filtros ativos · {active.join(' · ')}</span>}
          <Button variant="ghost" disabled={!active.length} onClick={() => set(blank)}>
            <FilterX size={18} aria-hidden />
            Limpar filtros
          </Button>
        </div>
        <DataTable
          key={JSON.stringify(filters)}
          title={titles[view]}
          rows={filtered}
          columns={columns(view, open)}
          empty={
            active.length ? 'Nenhuma correspondência' : queue ? 'Fila vazia' : 'Nenhuma solicitação'
          }
        />
      </div>
    </>
  );
}
