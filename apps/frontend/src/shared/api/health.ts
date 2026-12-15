import { useQuery } from '@tanstack/react-query';
import { environment } from '@/shared/config/environment';
import { healthKey } from '@/shared/query/query-keys';
import { api } from './client';
import { ApiError } from './errors';
export type Health = { status: 'ok'; uptime: number };
export function parseHealth(input: unknown): Health {
  if (
    !input ||
    typeof input !== 'object' ||
    !('status' in input) ||
    input.status !== 'ok' ||
    !('uptime' in input) ||
    typeof input.uptime !== 'number' ||
    !Number.isSafeInteger(input.uptime) ||
    input.uptime < 0
  )
    throw new ApiError('invalid');
  return { status: 'ok', uptime: input.uptime };
}
export function getHealth(signal?: AbortSignal) {
  return api.get('/health', { signal, decode: parseHealth });
}
export function useHealth() {
  const { origin, mocked } = environment();
  return useQuery({
    queryKey: healthKey(origin, mocked),
    queryFn: ({ signal }) => getHealth(signal),
    retry: false,
    staleTime: 0,
    networkMode: 'always',
  });
}
