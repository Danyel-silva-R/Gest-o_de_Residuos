import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { type Collection, Pages, Results } from './collection';
import './table.css';

export type Column<T> = { label: string; cell: (row: T) => ReactNode; sort?: (row: T) => string };
export function DataTable<T extends { id: string }>({
  columns,
  rows,
  title,
  empty,
  pageSize = 5,
}: {
  columns: Column<T>[];
  rows: Collection<T>;
  title: string;
  empty: string;
  pageSize?: number;
}) {
  const [page, change] = useState(0);
  const [order, set] = useState<{ key: string; ascending: boolean }>();
  const sorter = columns.find((c) => c.label === order?.key)?.sort;
  return (
    <Results items={rows} empty={empty}>
      {(items) => {
        const list = sorter
          ? [...items].sort(
              (a, b) =>
                sorter(a).localeCompare(sorter(b), 'pt-BR', { numeric: true }) *
                (order?.ascending ? 1 : -1),
            )
          : items;
        const total = Math.ceil(list.length / pageSize);
        const current = Math.min(page, total - 1);
        return (
          <div className="data-list">
            <p className="data-hint">Deslize a tabela ou use as setas para ver mais colunas.</p>
            <div role="region" aria-label={title} tabIndex={0} className="data-scroll">
              <table>
                <caption className="sr-only">{title}</caption>
                <thead>
                  <tr>
                    {columns.map(({ label, sort }) => {
                      const active = label === order?.key;
                      const Icon = active ? (order.ascending ? ArrowUp : ArrowDown) : ArrowUpDown;
                      return (
                        <th
                          key={label}
                          scope="col"
                          aria-sort={
                            active ? (order.ascending ? 'ascending' : 'descending') : undefined
                          }
                        >
                          {sort ? (
                            <button
                              type="button"
                              onClick={() => {
                                change(0);
                                set({ key: label, ascending: !active || !order.ascending });
                              }}
                            >
                              {label}
                              <Icon size={16} aria-hidden />
                            </button>
                          ) : (
                            label
                          )}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {list.slice(current * pageSize, (current + 1) * pageSize).map((row) => (
                    <tr key={row.id}>
                      {columns.map(({ label, cell }, index) =>
                        index === 0 ? (
                          <th scope="row" key={label}>
                            {cell(row)}
                          </th>
                        ) : (
                          <td key={label}>{cell(row) ?? '—'}</td>
                        ),
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pages page={current} count={total} change={change} />
          </div>
        );
      }}
    </Results>
  );
}
