import { randomUUID } from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { logger } from '../../config/logger';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      id: string;
    }
  }
}

/** Cria (ou reaproveita) o identificador da requisicao, usado na resposta e no log. */
export const requestId: (req: Request, res: Response, next: NextFunction) => void = (
  req,
  res,
  next,
) => {
  const doCliente = req.header('x-request-id');
  req.id = doCliente && /^[\w-]{8,64}$/.test(doCliente) ? doCliente : randomUUID();
  res.setHeader('X-Request-Id', req.id);
  next();
};

export const cabecalhosSeguranca: (req: Request, res: Response, next: NextFunction) => void = (
  _req,
  res,
  next,
) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  next();
};

/** Loga fim de requisicao: metodo, rota, status e duracao. Nunca corpo nem query. */
export const registrarAcesso: (req: Request, res: Response, next: NextFunction) => void = (
  req,
  res,
  next,
) => {
  const inicio = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - inicio) / 1_000_000;
    logger().info(
      {
        requestId: req.id,
        rota: req.path,
        metodo: req.method,
        status: res.statusCode,
        ms: Math.round(ms),
      },
      'requisicao',
    );
  });
  next();
};
