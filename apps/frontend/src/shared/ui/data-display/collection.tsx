import type { ReactNode } from 'react';
import { Button } from '../primitives/button';
import { Input } from '../forms/fields';
import { EmptyState, ErrorState, LoadingState } from '../feedback/feedback';
export type Collection<T> = T[] | 'loading' | 'error';
export function dateLabel(iso: string) {
  const [year, month, day] = iso.split('-');
  return [day, month, year].join('/');
}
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
    <nav
      aria-label="Páginas de solicitações"
      className="flex flex-wrap items-center justify-between gap-3"
    >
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
