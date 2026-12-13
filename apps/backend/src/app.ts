import express, { type Express } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import { carregarEnv, type Ambiente } from './config/env';
import { cabecalhosSeguranca, registrarAcesso, requestId } from './core/http/middlewares';
import { filtroErros, rotaNaoEncontrada } from './core/erros/filtro-erros';
import { guardaCsrf } from './core/seguranca/csrf';
import type { DependenciasApp } from './core/sessao/contexto';
import { AppDataSource, type Origem } from './db/data-source';
import { registrarAuthRotas } from './modulos/auth/auth.routes';
import { registrarLocalidadesRotas } from './modulos/localidades/localidades.routes';
import { registrarOrganizacoesRotas } from './modulos/organizacoes/organizacoes.routes';
import { registrarUsersRotas } from './modulos/users/users.routes';
import { registrarCsrfRotas } from './core/seguranca/csrf.routes';

export interface OpcoesApp {
  /** Banco. O teste de integracao aponta para um Postgres real (ou fakes unitarios). */
  origem?: Origem;
  /** Relogio injetavel (o teste controla janelas e expiracoes). */
  agora?: () => Date;
}

/**
 * Monta o Express. Nao abre conexao: quem decide isso e o main.ts.
 * Ordem: requestId -> seguranca -> CORS -> parser -> cookies -> CSRF -> rotas -> erros.
 * O CSRF vem antes das rotas: requisicao que muda dados sem token valido
 * recebe 403 antes de qualquer escrita.
 */
export function criarApp(ambiente?: Ambiente, opcoes: OpcoesApp = {}): Express {
  if (!ambiente) {
    dotenv.config({ quiet: true });
    ambiente = carregarEnv();
  }
  const app = express();
  app.disable('x-powered-by');

  const deps: DependenciasApp = {
    ambiente,
    origem: opcoes.origem ?? { obter: () => AppDataSource },
    agora: opcoes.agora ?? (() => new Date()),
  };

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

  app.use('/api/v1', guardaCsrf(deps));

  const rotas = express.Router();
  registrarAuthRotas(rotas, deps);
  registrarUsersRotas(rotas, deps);
  registrarOrganizacoesRotas(rotas, deps);
  registrarLocalidadesRotas(rotas, deps);
  registrarCsrfRotas(rotas, deps);
  app.use('/api/v1', rotas);

  app.use(rotaNaoEncontrada);
  app.use(filtroErros);
  return app;
}
