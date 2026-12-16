import { useState } from 'react';
import { Plus } from 'lucide-react';
import { PageHeader } from '@/app/layouts/PageFrame';
import { type Column, DataTable } from '@/shared/ui/data-display/DataTable';
import { PeriodFields, dateLabel, within } from '@/shared/ui/data-display/collection';
import { Checkbox, Input, Select } from '@/shared/ui/forms/fields';
import { Button } from '@/shared/ui/primitives/button';
import {
  type Area,
  type EquipmentData,
  type RecordItem,
  type Visit,
  identifier,
  names,
} from './models';
import { AvailabilitySummary, ContainerStatusBadge, StatusBadge } from './Status';
import { RestrictionInfo } from './Details';
import './equipment.css';
const create = {
  conteineres: 'Cadastrar contêiner',
  manutencoes: 'Registrar manutenção',
  ocorrencias: 'Registrar ocorrência',
};
const field = (row: RecordItem) => ('code' in row ? row.location?.place : row.equipment);
const date = (row: RecordItem) => ('code' in row ? row.updated : row.date);
const display = (value?: string) => value && dateLabel(value);
const blank = { query: '', status: '', place: '', restricted: false, period: { from: '', to: '' } };
export function EquipmentListing({
  area,
  data,
  visit,
  municipality,
  restricted = false,
}: {
  area: Area;
  data: EquipmentData;
  visit: Visit;
  municipality: string;
  restricted?: boolean;
}) {
  const section = data[area];
  const [filters, set] = useState({ ...blank, restricted });
  const { query, status, place, period } = filters;
  const inventory = area === 'conteineres';
  const rows = section.rows;
  const list: RecordItem[] = Array.isArray(rows) ? rows : [];
  const matches = list.filter(
    (row) =>
      (!filters.restricted || ('code' in row && row.restriction)) &&
      (!place || field(row) === place) &&
      (!status || row.status === status) &&
      within(date(row), period) &&
      [identifier(row), 'code' in row ? row.asset : row.equipment, row.description].some((value) =>
        value?.toLocaleLowerCase('pt-BR').includes(query.trim().toLocaleLowerCase('pt-BR')),
      ),
  );
  const active = [
    query.trim(),
    status,
    place,
    period.from && 'De ' + dateLabel(period.from),
    period.to && 'Até ' + dateLabel(period.to),
    filters.restricted && 'Com restrições',
  ].filter(Boolean);
  const options = (values: (string | undefined)[]) =>
    [...new Set(values.filter(Boolean))].map((value) => <option key={value}>{value}</option>);
  const open = (row: RecordItem) => visit(area + '/' + row.id);
  const columns: Column<RecordItem>[] = [
    {
      label: inventory ? 'Identificação' : 'Referência',
      sort: identifier,
      cell: (r) => (
        <Button variant="link" className="px-0" onClick={() => open(r)}>
          {identifier(r)}
        </Button>
      ),
    },
    { label: 'Descrição', cell: (r) => r.description },
    {
      label: 'Situação',
      sort: (r) => r.status ?? '',
      cell: (r) =>
        'code' in r ? (
          <ContainerStatusBadge status={r.status} />
        ) : (
          <StatusBadge area={area} status={r.status} />
        ),
    },
    { label: inventory ? 'Último local' : 'Contêiner', cell: (r) => field(r) ?? 'Não informado' },
  ];
  if (area !== 'manutencoes')
    columns.push({ label: 'Atendimento', cell: (r) => ('service' in r ? r.service : undefined) });
  if (!inventory)
    columns.push({ label: 'Registro', cell: (r) => display(date(r)), sort: (r) => date(r) ?? '' });
  if (area === 'manutencoes')
    columns.push(
      { label: 'Previsão', cell: (r) => ('expected' in r && display(r.expected)) || undefined },
      { label: 'Conclusão', cell: (r) => ('completed' in r && display(r.completed)) || undefined },
      { label: 'Responsável', cell: (r) => ('responsible' in r ? r.responsible : undefined) },
    );
  else
    columns.push({
      label: 'Atualização',
      cell: (r) => display(r.updated),
      sort: (r) => r.updated ?? '',
    });
  if (filters.restricted)
    columns.push({
      label: 'Restrições',
      cell: (r) => 'code' in r && r.restriction && <RestrictionInfo value={r.restriction} />,
    });
  columns.push({
    label: 'Ações',
    cell: (r) => (
      <Button
        size="sm"
        variant="outline"
        aria-label={'Detalhes de ' + identifier(r)}
        onClick={() => open(r)}
      >
        Detalhes
      </Button>
    ),
  });
  return (
    <div className="sm-stack">
      <div className="sm-row justify-between">
        <PageHeader
          eyebrow={municipality}
          title={names[area]}
          description={
            (inventory ? 'Inventário e restrições de uso.' : 'Acompanhe os registros municipais.') +
            (section.updated ? ' Atualização em ' + section.updated + '.' : '')
          }
        />
        {section.create && (
          <Button onClick={() => visit(area + '/novo')}>
            <Plus aria-hidden size={18} />
            {create[area]}
          </Button>
        )}
      </div>
      {!!section.metrics?.length && <AvailabilitySummary metrics={section.metrics} />}
      <section className="sm-box sm-stack">
        <h2>{inventory ? 'Filtrar por atualização' : 'Filtrar por registro'}</h2>
        <div className="sm-filters">
          <Input
            type="search"
            label="Buscar"
            placeholder={inventory ? 'Código ou patrimônio' : 'Referência ou descrição'}
            value={query}
            onChange={(e) => set({ ...filters, query: e.target.value })}
          />
          <Select
            label="Situação"
            value={status}
            onChange={(e) => set({ ...filters, status: e.target.value })}
          >
            <option value="">Todas</option>
            {options(list.map((r) => r.status))}
          </Select>
          <Select
            label={inventory ? 'Último local' : 'Contêiner'}
            value={place}
            onChange={(e) => set({ ...filters, place: e.target.value })}
          >
            <option value="">Todos</option>
            {options(list.map(field))}
          </Select>
          <PeriodFields period={period} onChange={(period) => set({ ...filters, period })} />
        </div>
        <div className="sm-row">
          {inventory && (
            <Checkbox
              label="Somente com restrições"
              checked={filters.restricted}
              onChange={(e) => set({ ...filters, restricted: e.target.checked })}
            />
          )}
          {active.length > 0 && (
            <>
              <span>Filtros · {active.join(' · ')}</span>
              <Button variant="link" onClick={() => set(blank)}>
                Limpar filtros
              </Button>
            </>
          )}
        </div>
      </section>
      <p role="status">
        {Array.isArray(rows) && 'Resultados · ' + matches.length + ' · '}Consulta e ordenação locais
      </p>
      <DataTable<RecordItem>
        key={JSON.stringify(filters)}
        rows={Array.isArray(rows) ? matches : rows}
        title={names[area]}
        empty={active.length ? 'Sem correspondências' : 'Nenhum registro informado'}
        columns={columns}
      />
    </div>
  );
}
