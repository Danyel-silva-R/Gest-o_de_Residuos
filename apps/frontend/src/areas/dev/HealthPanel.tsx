import { RefreshCw, Server } from 'lucide-react';
import type { Health } from '@/shared/api/health';
import { ApiError } from '@/shared/api/errors';
import {
  Alert,
  EmptyState,
  ErrorState,
  LoadingState,
  Spinner,
} from '@/shared/ui/feedback/feedback';
import { Button } from '@/shared/ui/primitives/button';

type Props = {
  origin: string;
  mocked: boolean;
  data?: Health;
  error?: unknown;
  fetching: boolean;
  cancelled?: boolean;
  onRetry: () => void;
  onCancel: () => void;
};
export function HealthPanel({
  origin,
  mocked,
  data,
  error,
  fetching,
  cancelled,
  onRetry,
  onCancel,
}: Props) {
  const failed = !fetching && !cancelled && !!error;
  return (
    <section
      aria-labelledby="health-title"
      className="grid gap-6 rounded-xl border border-input bg-surface p-5 sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="health-title" className="flex items-center gap-3 text-card font-semibold">
          <Server aria-hidden />
          Processo da API
        </h2>
        <span className="rounded-lg bg-secondary px-3 py-1 text-sm font-semibold">
          {mocked ? 'Modo simulado' : 'Modo real'}
        </span>
      </div>
      <dl className="grid gap-4 border-y border-input py-4 sm:grid-cols-2">
        <div>
          <dt className="text-muted-foreground">Origem configurada</dt>
          <dd className="font-medium [overflow-wrap:anywhere]">{origin}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Requisição</dt>
          <dd className="font-mono">GET /health</dd>
        </div>
      </dl>
      {fetching &&
        (data ? (
          <p className="flex items-center gap-2" role="status">
            <Spinner />
            Atualizando resposta…
          </p>
        ) : (
          <LoadingState label="Consultando o processo…" />
        ))}
      {cancelled && (
        <div role="status">
          <EmptyState
            title="Consulta cancelada"
            description="Inicie uma nova consulta quando quiser."
          />
        </div>
      )}
      {failed && (
        <ErrorState
          title={
            error instanceof ApiError && error.status
              ? 'Erro HTTP ' + error.status
              : 'Falha na consulta'
          }
          message={
            error instanceof ApiError ? error.message : 'Não foi possível concluir a consulta.'
          }
          onRetry={onRetry}
        />
      )}
      {data && (
        <Alert
          variant={failed || cancelled ? 'information' : 'success'}
          title={fetching || failed || cancelled ? 'Última resposta válida' : 'Resposta válida'}
          description={'Status ok · Processo ativo há ' + data.uptime + ' s.'}
        />
      )}
      {!failed && (
        <div>
          {fetching ? (
            <Button variant="outline" onClick={onCancel}>
              Cancelar consulta
            </Button>
          ) : (
            <Button onClick={onRetry}>
              <RefreshCw aria-hidden />
              Consultar novamente
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
