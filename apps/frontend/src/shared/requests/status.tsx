import { Badge } from '@/shared/ui/data-display/display';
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
