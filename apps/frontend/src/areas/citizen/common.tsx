import { type ReactNode } from 'react';
import { Button } from '@/shared/ui/primitives/button';
import { Input, Select } from '@/shared/ui/forms/fields';
import { EmptyState, ErrorState, LoadingState } from '@/shared/ui/feedback/feedback';
import type { Collection, Municipality } from './models';

export function Results<T>({
  items,
  empty,
  children,
}: {
  items: Collection<T>;
  empty: string;
  children: (rows: T[]) => ReactNode;
}) {
  if (items === 'loading') return <LoadingState label="Carregando informações…" />;
  if (items === 'error')
    return (
      <ErrorState title="Consulta indisponível" message="Tente consultar novamente mais tarde." />
    );
  if (!items.length)
    return (
      <EmptyState title={empty} description="Não há informações para exibir nesta consulta." />
    );
  return children(items);
}
export function LocationFields({
  places,
  city,
  district,
  onCity,
  onDistrict,
  required = false,
  errors,
}: {
  places: Municipality[];
  city: string;
  district: string;
  onCity: (v: string) => void;
  onDistrict: (v: string) => void;
  required?: boolean;
  errors?: { municipality?: string; district?: string };
}) {
  const options = places.find((p) => p.name === city)?.neighborhoods ?? [];
  return (
    <>
      <Select
        id="municipality"
        label="Município"
        required={required}
        value={city}
        error={errors?.municipality}
        onChange={(e) => onCity(e.target.value)}
      >
        <option value="" disabled>
          Selecione
        </option>
        {places.map((p) => (
          <option key={p.name}>{p.name}</option>
        ))}
      </Select>
      <Select
        id="district"
        label="Bairro"
        required={required}
        value={district}
        disabled={!city}
        error={errors?.district}
        onChange={(e) => onDistrict(e.target.value)}
      >
        <option value="">{required ? 'Selecione' : 'Todos os bairros'}</option>
        {options.map((p) => (
          <option key={p}>{p}</option>
        ))}
      </Select>
    </>
  );
}
export type Period = { from: string; to: string };
export function PeriodFields({
  period,
  onChange,
}: {
  period: Period;
  onChange: (value: Period) => void;
}) {
  return (
    <>
      <Input
        type="date"
        label="De"
        value={period.from}
        onChange={(e) => onChange({ ...period, from: e.target.value })}
      />
      <Input
        type="date"
        label="Até"
        value={period.to}
        error={
          period.to && period.to < period.from
            ? 'A data final deve ser igual ou posterior à inicial.'
            : undefined
        }
        onChange={(e) => onChange({ ...period, to: e.target.value })}
      />
    </>
  );
}
export function within(date: string | undefined, { from, to }: Period) {
  if (!from && !to) return true;
  return !!date && (!from || date >= from) && (!to || date <= to);
}
export function Facts({ fields }: { fields: Record<string, string | undefined> }) {
  return (
    <dl className="cp-facts">
      {Object.entries(fields)
        .filter(([, value]) => value)
        .map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
    </dl>
  );
}
export function Pages({
  page,
  count,
  change,
}: {
  page: number;
  count: number;
  change: (index: number) => void;
}) {
  if (count < 2) return null;
  return (
    <nav aria-label="Páginas de solicitações" className="cp-row">
      <Button variant="outline" disabled={!page} onClick={() => change(page - 1)}>
        Anterior
      </Button>
      <span role="status">
        Página {page + 1} de {count}
      </span>
      <Button variant="outline" disabled={page + 1 >= count} onClick={() => change(page + 1)}>
        Próxima
      </Button>
    </nav>
  );
}
