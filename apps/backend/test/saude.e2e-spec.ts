import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('health', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1', { exclude: ['health'] });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('responde 200 sem depender do banco', async () => {
    const resposta = await request(app.getHttpServer()).get('/health').expect(200);
    expect(resposta.body.status).toBe('ok');
    expect(typeof resposta.body.uptime).toBe('number');
  });

  it('rota inexistente responde 404', async () => {
    await request(app.getHttpServer()).get('/api/v1/nao-existe').expect(404);
  });
});
