import { validarAmbiente } from './env';

/**
 * Instancia unica do ambiente validado. Um modulo que precise de configuracao
 * importa `env`; nunca le `process.env`.
 *
 * O boot valida de novo e derruba o processo se algo estiver errado
 * (ver `src/main.ts`), com a mensagem lista de todos os problemas de uma vez.
 */
export const env = validarAmbiente(process.env);
