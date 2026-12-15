import '../src/carregar-ambiente';
import 'reflect-metadata';
import fs from 'node:fs';
import path from 'node:path';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { criarAplicacao } from '../src/bootstrap';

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
});
