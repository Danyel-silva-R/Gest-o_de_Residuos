import '../src/carregar-ambiente';
import 'reflect-metadata';
import fs from 'node:fs';
import path from 'node:path';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { criarAplicacao } from '../src/bootstrap';
import { MODULE_METADATA } from '@nestjs/common/constants';
import { AppModule } from '../src/app.module';
import { PlatformModule } from '../src/common/platform/platform.module';
import { env } from '../src/common/config/env.instance';
import { PrismaService } from '../src/common/prisma/prisma.service';

describe('health', () => {
  let app: INestApplication;

  beforeAll(async () => {
    // Bootstrap identico ao de producao (mesmo prefixo, CORS, filtro e Swagger).
    app = await criarAplicacao();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('responde 200 sem depender do banco', async () => {
    const resposta = await request(app.getHttpServer()).get('/health').expect(200);
    const versaoDoPacote = JSON.parse(
      fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'),
    ).version as string;

    // Contrato (API_HTTP.md): { status, version, uptime } — sem sessao, sem banco.
    expect(resposta.body).toEqual({
      status: 'ok',
      version: versaoDoPacote,
      uptime: expect.any(Number),
    });
    // A rota e `/health`, fora do prefixo `/api/v1`.
    await request(app.getHttpServer()).get('/api/v1/health').expect(404);
  });

  it('rota inexistente responde 404 no envelope C3 com requestId', async () => {
    const resposta = await request(app.getHttpServer()).get('/api/v1/nao-existe').expect(404);
    expect(resposta.body.code).toBe('NotFound');
    expect(typeof resposta.body.requestId).toBe('string');
    expect(resposta.headers['x-request-id']).toBe(resposta.body.requestId);
  });

  it('publica o OpenAPI em /api/v1/docs', async () => {
    await request(app.getHttpServer()).get('/api/v1/docs').expect(200);
    const json = await request(app.getHttpServer()).get('/api/v1/docs/json').expect(200);
    expect(json.body.openapi).toMatch(/^3\./);
    expect(json.body.info.title).toBe('API - Gestao de Residuos');
    expect(Object.keys(json.body.paths)).toContain('/api/v1/auth/login');
  });

  it('o cliente de plataforma (BYPASSRLS) nunca esta no runtime do AppModule (C10)', () => {
    // C10: antes o CommonModule instanciava e exportava o cliente
    // residuos_platform para todo modulo, e qualquer injecao acidental ganhava
    // BYPASSRLS. Ele so existe no PlatformModule, que o AppModule nao importa.
    //
    // A prova percorre o GRAFO de modulos pelos metadados (dados puros: nunca
    // instancia providers — `app.get(Classe)` instanciaria o cliente).
    const vistos = new Set<unknown>();
    const pendentes: unknown[] = [AppModule];

    while (pendentes.length > 0) {
      const entrada = pendentes.pop();
      if (entrada === undefined) {
        continue;
      }
      // `imports` guarda a classe do modulo; um import dinamico vem como
      // ForwardReference e nao interessa aqui (o grafo estatico basta).
      const modulo = (
        typeof entrada === 'object' && entrada !== null && 'constructor' in entrada
          ? (entrada as { constructor: unknown }).constructor
          : entrada
      ) as object | undefined;
      if (modulo === undefined || vistos.has(modulo)) {
        continue;
      }
      vistos.add(modulo);
      const metadados = Reflect.getMetadata(MODULE_METADATA.IMPORTS, modulo) as
        unknown[] | undefined;
      const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, modulo) as
        unknown[] | undefined;

      for (const provider of providers ?? []) {
        const token =
          typeof provider === 'object' && provider !== null && 'provide' in provider
            ? (provider as { provide: unknown }).provide
            : provider;
        expect(String(token)).not.toContain('PlatformPrismaService');
      }
      // Nenhum modulo do grafo e o de plataforma.
      expect(modulo).not.toBe(PlatformModule);
      for (const importado of metadados ?? []) {
        pendentes.push(importado);
      }
    }
    expect(vistos.size).toBeGreaterThan(5);

    // O runtime comum continua com o PrismaService (papel residuos_app) e as
    // duas URLs sao de papeis diferentes (o de plataforma tem BYPASSRLS).
    const runtime = app.get<{ organizacao?: unknown }>(PrismaService, { strict: false });
    expect(runtime?.organizacao).toBeDefined();
    expect(env.platformDatabaseUrl).not.toEqual(env.databaseUrl);
  });
});
