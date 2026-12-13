import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { logger } from '../../config/logger';
import { mascararObjeto } from '../logs/mascaramento';
import { ErroAplicacao } from './erro-aplicacao';

export const rotaNaoEncontrada: RequestHandler = (req, res) => {
  res.status(404).json({
    code: 'RotaNaoEncontrada',
    message: `Rota ${req.method} ${req.path} nao existe.`,
    requestId: req.id,
  });
};

export const filtroErros: ErrorRequestHandler = (erro, req, res, _next) => {
  if (erro instanceof ErroAplicacao) {
    if (erro.httpStatus === 429) {
      res.setHeader('Retry-After', String(erro.retryAfterSegundos ?? 60));
    }
    res.status(erro.httpStatus).json({
      code: erro.code,
      message: erro.message,
      requestId: req.id,
      ...(erro.fieldErrors ? { fieldErrors: erro.fieldErrors } : {}),
    });
    return;
  }

  if (erro instanceof ZodError) {
    res.status(400).json({
      code: 'EntradaInvalida',
      message: 'Dados invalidos.',
      requestId: req.id,
      fieldErrors: erro.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    });
    return;
  }

  // 500 nunca expoe detalhe interno; o log guarda o erro ja mascarado.
  logger().error(
    {
      requestId: req.id,
      rota: req.path,
      erro: mascararObjeto(erro instanceof Error ? erro.message : erro),
    },
    'erro nao tratado',
  );
  res.status(500).json({
    code: 'ErroInterno',
    message: 'Erro interno. Tente novamente.',
    requestId: req.id,
  });
};
