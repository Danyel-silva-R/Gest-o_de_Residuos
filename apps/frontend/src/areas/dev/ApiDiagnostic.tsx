import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { PageHeader } from '@/app/layouts/PageFrame';
import { useHealth } from '@/shared/api/health';
import { environment } from '@/shared/config/environment';
import { healthKey } from '@/shared/query/query-keys';
import { HealthPanel } from './HealthPanel';
export function ApiDiagnostic() {
  const config = environment();
  const client = useQueryClient();
  const query = useHealth();
  const [cancelled, setCancelled] = useState(false);
  function cancel() {
    setCancelled(true);
    void client.cancelQueries({ queryKey: healthKey(config.origin, config.mocked), exact: true });
  }
  function retry() {
    setCancelled(false);
    void query.refetch();
  }
  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <PageHeader
        eyebrow="Desenvolvimento"
        title="Diagnóstico da API"
        description="Esta consulta verifica apenas o processo HTTP. O banco de dados e os serviços externos não são avaliados."
      />
      <HealthPanel
        {...config}
        data={query.data}
        error={query.error}
        fetching={query.isFetching}
        cancelled={cancelled}
        onRetry={retry}
        onCancel={cancel}
      />
    </div>
  );
}
