import express, { type Express } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { carregarEnv, type Ambiente } from './config/env';
import { cabecalhosSeguranca, registrarAcesso, requestId } from './core/http/middlewares';
import { filtroErros, rotaNaoEncontrada } from './core/erros/filtro-erros';

/**
 * Monta o Express. Nao abre conexao com banco: quem decide isso e o main.ts.
 * Ordem importa: requestId -> seguranca -> CORS -> parser -> cookies -> rotas -> erros.
 */
export function criarApp(ambiente: Ambiente = carregarEnv()): Express {
  const app = express();
  app.disable('x-powered-by');

  app.use(requestId);
  app.use(registrarAcesso);
  app.use(cabecalhosSeguranca);
  app.use(
    cors({
      origin: ambiente.corsOrigins,
      credentials: true,
      allowedHeaders: ['Content-Type', 'X-CSRF-Token', 'Idempotency-Key', 'X-Request-Id'],
      exposedHeaders: ['X-Request-Id'],
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.get('/api/v1/saude', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      versao: '0.1.0',
      uptime: Math.round(process.uptime()),
    });
  });

  app.use(rotaNaoEncontrada);
  app.use(filtroErros);
  return app;
}
