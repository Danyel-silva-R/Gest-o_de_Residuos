import { http } from 'msw';
import { environment } from '@/shared/config/environment';
import { healthScenario } from '../scenarios/health';
export function healthHandler(scenario: string | null = null) {
  return http.get(environment().origin + '/health', () => healthScenario(scenario));
}
