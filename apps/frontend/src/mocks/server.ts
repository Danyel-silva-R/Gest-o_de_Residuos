import { setupServer } from 'msw/node';
import { healthHandler } from './handlers/health';
export const server = setupServer(healthHandler());
