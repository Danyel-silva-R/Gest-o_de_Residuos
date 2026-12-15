import { HttpResponse, delay } from 'msw';
import { healthy } from '../fixtures/health';
export async function healthScenario(scenario: string | null) {
  switch (scenario) {
    case 'slow':
      await delay(3500);
      break;
    case 'timeout':
      await delay(12000);
      break;
    case 'network':
      return HttpResponse.error();
    case 'invalid':
      return HttpResponse.json({ status: 'ok', uptime: '420' });
    case 'malformed':
      return new HttpResponse('{', { headers: { 'Content-Type': 'application/json' } });
    case 'empty':
      return new HttpResponse(null, { status: 204 });
    case 'http':
      return new HttpResponse(null, { status: 503 });
  }
  return HttpResponse.json(healthy);
}
