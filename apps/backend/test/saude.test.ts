import request from 'supertest';
import { criarApp } from '../src/app';
import { carregarEnv } from '../src/config/env';

describe('GET /api/v1/saude', () => {
  const app = criarApp(carregarEnv({ ...process.env }));

  it('responde 200 com status, versao e uptime, sem depender do banco', async () => {
    const resposta = await request(app).get('/api/v1/saude');

    expect(resposta.status).toBe(200);
    expect(resposta.body.status).toBe('ok');
    expect(typeof resposta.body.versao).toBe('string');
    expect(typeof resposta.body.uptime).toBe('number');
  });

  it('devolve X-Request-Id na resposta', async () => {
    const resposta = await request(app).get('/api/v1/saude');

    expect(resposta.headers['x-request-id']).toMatch(/^[\w-]{8,64}$/);
  });

  it('rota inexistente responde 404 no formato padrao de erro', async () => {
    const resposta = await request(app).get('/api/v1/nao-existe');

    expect(resposta.status).toBe(404);
    expect(resposta.body.code).toBe('RotaNaoEncontrada');
    expect(typeof resposta.body.requestId).toBe('string');
  });
});
