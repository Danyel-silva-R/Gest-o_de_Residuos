import { Inbox } from 'lucide-react';
import { useState } from 'react';
import {
  Alert,
  EmptyState,
  ErrorState,
  LoadingState,
  Progress,
  Skeleton,
  Spinner,
  Toast,
} from '@/shared/ui/feedback/feedback';
import { Button } from '@/shared/ui/primitives/button';
import { Board, Sample } from './Board';
export default { title: 'Feedback/States', tags: ['autodocs'] };
export const AlertExample = {
  name: 'Alert',
  render: () => (
    <div className="tiles">
      <Alert title="Informação" description="Há mais detalhes disponíveis." />
      <Alert variant="success" title="Concluído" description="O exemplo foi atualizado." />
      <Alert variant="warning" title="Atenção" description="Confira os campos antes de avançar." />
      <Alert variant="error" title="Erro" description="Não foi possível concluir a ação." />
    </div>
  ),
};
export const ProgressExample = {
  name: 'Progress',
  render: () => <Progress label="Progresso" value={64} />,
};
export const SkeletonExample = { name: 'Skeleton', render: () => <Skeleton /> };
export const SpinnerExample = { name: 'Spinner', render: () => <Spinner /> };
export const LoadingStateExample = { name: 'LoadingState', render: () => <LoadingState /> };
export const EmptyStateExample = {
  name: 'EmptyState',
  render: () => (
    <EmptyState
      icon={<Inbox />}
      title="Sem resultados"
      description="Tente uma combinação diferente."
      action={<Button variant="outline">Limpar filtros</Button>}
    />
  ),
};
function Retry() {
  const [tried, setTried] = useState(false);
  return tried ? (
    <LoadingState />
  ) : (
    <ErrorState
      title="Falha ao carregar"
      message="Verifique a conexão."
      onRetry={() => setTried(true)}
    />
  );
}
export const ErrorStateExample = { name: 'ErrorState', render: () => <Retry /> };
function Notifications() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Mostrar aviso</Button>
      <Toast
        open={open}
        onOpenChange={setOpen}
        variant="success"
        title="Concluído"
        description="Preferências de exemplo salvas."
      />
    </>
  );
}
export const ToastExample = { name: 'Toast', render: () => <Notifications /> };
export const Conjunto = {
  render: () => (
    <Board title="Feedback" description="Mensagens persistentes, andamento e recuperação.">
      <Sample title="Alertas">{AlertExample.render()}</Sample>
      <Sample title="Andamento">
        {LoadingStateExample.render()}
        {ProgressExample.render()}
      </Sample>
      <div className="tiles">
        <Sample title="Sem conteúdo">{EmptyStateExample.render()}</Sample>
        <Sample title="Nova tentativa">
          <Retry />
        </Sample>
      </div>
    </Board>
  ),
};
