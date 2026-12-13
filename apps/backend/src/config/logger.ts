import pino, { type Logger } from 'pino';
import { env } from './env';

let instancia: Logger | null = null;

export function logger(): Logger {
  if (!instancia) {
    instancia = pino({
      level: env().logLevel,
      base: undefined,
      timestamp: pino.stdTimeFunctions.isoTime,
      redact: {
        paths: [
          'req.headers.cookie',
          'req.headers.authorization',
          '*.senha',
          '*.senhaHash',
          '*.token',
        ],
        censor: '[omitido]',
      },
    });
  }
  return instancia;
}

/** Para testes que precisam trocar o destino dos logs. */
export function substituirLogger(novo: Logger | null): void {
  instancia = novo;
}
