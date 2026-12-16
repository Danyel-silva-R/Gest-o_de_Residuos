import { Badge } from '@/shared/ui/data-display/display';
import type { Area, Summary } from './models';
export const states = {
  conteineres: [
    ['Disponível', 'success'],
    ['Reservado', 'information'],
    ['Em uso', 'purple'],
    ['Em manutenção', 'warning'],
    ['Indisponível', 'neutral'],
  ],
  manutencoes: [
    ['Registrada', 'information'],
    ['Em andamento', 'warning'],
    ['Concluída', 'success'],
    ['Cancelada', 'neutral'],
  ],
  ocorrencias: [
    ['Registrada', 'information'],
    ['Em análise', 'warning'],
    ['Resolvida', 'success'],
    ['Encerrada', 'neutral'],
  ],
} as const;
export function StatusBadge({ area, status }: { area: Area; status?: string }) {
  const entry = states[area].find(([key]) => key === status);
  return (
    <Badge variant={entry?.[1] ?? 'neutral'}>
      {entry?.[0] ?? (status ? 'Situação desconhecida' : 'Situação não informada')}
    </Badge>
  );
}
export function ContainerStatusBadge({ status }: { status?: string }) {
  return <StatusBadge area="conteineres" status={status} />;
}
export function AvailabilitySummary({ metrics }: { metrics: Summary[] }) {
  return (
    <dl className="equipment-summary">
      {metrics.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>
            {value === 'na'
              ? 'Não se aplica'
              : value === null
                ? 'Desconhecido'
                : (value ?? 'Não informado')}
          </dd>
        </div>
      ))}
    </dl>
  );
}
