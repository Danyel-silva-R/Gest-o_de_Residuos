import path from 'node:path';
import type { Express } from 'express';
import supertest, { type Agent } from 'supertest';
import { carregarEnv, type Ambiente } from '../../src/config/env';
import { criarApp } from '../../src/app';
import { DataSource } from 'typeorm';
import 'reflect-metadata';

/**
 * Ajuda dos testes de integracao/e2e: app montado com o Postgres real e CSRF
 * obtido antes de cada POST/PATCH (o token e de uso unico).
 */

export const ambiente: Ambiente = carregarEnv({});

/** Argon2 reduzido so no teste: o custo real e o da API em producao. */
export const ambienteRapido: Ambiente = {
  ...ambiente,
  argon2: { memoriaKib: 8192, iteracoes: 1, paralelismo: 1 },
};

export const URL_BANCO_TESTE =
  process.env.DATABASE_URL ?? 'postgresql://residuos:residuos@127.0.0.1:5432/residuos_dev';

let fonte: DataSource | null = null;
let appPronta: Express | null = null;
let bancoNoAr = false;
let inicializado = false;

/** Conecta no Postgres, aplica as migrations pendentes e monta o app. */
export async function prepararApp(): Promise<{ app: Express | null; bancoNoAr: boolean }> {
  if (inicializado) {
    return { app: appPronta, bancoNoAr };
  }
  inicializado = true;
  try {
    // Mesmas entidades/migrations da API (glob relativo a src/db).
    const base = path.resolve(__dirname, '../../src/db');
    fonte = new DataSource({
      type: 'postgres',
      url: URL_BANCO_TESTE,
      entities: [path.join(base, 'entidades/*.entidade.{ts,js}')],
      migrations: [path.join(base, 'migrations/*.{ts,js}')],
      synchronize: false,
    });
    await fonte.initialize();
    await fonte.runMigrations({ transaction: 'all' });
    bancoNoAr = true;
    appPronta = criarApp(ambienteRapido, { origem: { obter: () => fonte as DataSource } });
  } catch {
    bancoNoAr = false;
    appPronta = null;
  }
  return { app: appPronta, bancoNoAr };
}

export async function encerrar(): Promise<void> {
  if (fonte?.isInitialized) {
    await fonte.destroy();
  }
  fonte = null;
}

const app = (): Express => {
  if (!appPronta) {
    throw new Error('app indisponivel: banco de integracao fora do ar');
  }
  return appPronta;
};

export function banco(): DataSource {
  if (!fonte) {
    throw new Error('banco de integracao nao conectado');
  }
  return fonte;
}

export function cliente(): Agent {
  return supertest.agent(app());
}

export function anonimo(): Agent {
  return supertest(app());
}

export interface ParCsrf {
  cookie: string;
  cabecalho: string;
}

/** GET /csrf: devolve o par cookie/cabecalho do token de uso unico. */
export async function csrf(alvo: Agent): Promise<ParCsrf> {
  const resposta = await alvo.get('/api/v1/csrf');
  if (resposta.status !== 200) {
    throw new Error(`GET /csrf respondeu ${resposta.status}`);
  }
  const token = resposta.body.csrfToken as string;
  return { cookie: token, cabecalho: token };
}

/**
 * Peculiaridade do supertest: o cliente nao guarda o cookie `csrf` que o GET
 * recebe, entao o POST leva o par (cookie + cabecalho) explicitamente.
 */
export interface EnvioComCsrf {
  resposta: import('supertest').Test;
  csrf: ParCsrf;
}

export async function comCsrf(
  alvo: Agent,
  metodo: 'post' | 'patch',
  caminho: string,
  corpo: Record<string, unknown>,
): Promise<EnvioComCsrf> {
  const par = await csrf(alvo);
  const resposta = alvo[metodo](caminho)
    .set('X-CSRF-Token', par.cabecalho)
    .set('Cookie', `csrf=${par.cookie}`)
    .send(corpo);
  return { resposta, csrf: par };
}

export async function post(alvo: Agent, caminho: string, corpo: Record<string, unknown>) {
  return (await comCsrf(alvo, 'post', caminho, corpo)).resposta;
}

export async function patch(alvo: Agent, caminho: string, corpo: Record<string, unknown>) {
  return (await comCsrf(alvo, 'patch', caminho, corpo)).resposta;
}
