/**
 * Ambiente dos testes e2e: carrega `.env` e aponta o runtime para o banco de
 * teste (`residuos_test`), NUNCA para o banco de producao local.
 */
import { config } from 'dotenv';

config({ quiet: true });

const teste = process.env.TEST_DATABASE_URL;
if (!teste) {
  throw new Error('TEST_DATABASE_URL ausente: os testes e2e exigem o banco de teste migrado');
}
process.env.DATABASE_URL = teste;
process.env.APP_ENV = 'teste';
process.env.LOG_LEVEL = 'error';
// O teste injeta a origem em X-Forwarded-For (throttle por IP, C4).
// R2: um proxy reverso confiavel na frente (o teste injeta o IP do cliente).
process.env.TRUST_PROXY_HOPS = '1';
