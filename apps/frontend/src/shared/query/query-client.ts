import { QueryClient } from '@tanstack/react-query';
import { queryPolicy } from './query-policy';
export function createQueryClient() {
  return new QueryClient({ defaultOptions: queryPolicy });
}
