import { ApiError } from '@/shared/api/errors';
export function retryQuery(count: number, error: unknown) {
  return (
    count < 1 &&
    error instanceof ApiError &&
    (error.kind === 'network' ||
      error.kind === 'timeout' ||
      (error.kind === 'http' && [500, 502, 503, 504].includes(error.status ?? 0)))
  );
}
export const queryPolicy = {
  queries: {
    staleTime: 30000,
    gcTime: 300000,
    retry: retryQuery,
    retryDelay: 1000,
    refetchOnWindowFocus: false,
    retryOnMount: false,
  },
  mutations: { retry: false },
} as const;
