import { HttpAdapterHost, NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import type { INestApplication } from '@nestjs/common';
import { AppModule } from './app.module';
import { env } from './common/config/env.instance';
import { ErroHttpFilter } from './common/filters/erro-http.filter';

const CABECALHOS_PERMITIDOS = ['Content-Type', 'X-CSRF-Token', 'Idempotency-Key', 'X-Request-Id'];

/**
 * Bootstrap compartilhado por `main.ts` e pelos testes e2e. Exportado num
 * arquivo separado para importar isto nos testes NAO subir um servidor na
 * porta (o `main.ts` chama `bootstrap()` no fim do modulo).
 */
export async function criarAplicacao(): Promise<INestApplication> {
  const app = await NestFactory.create(AppModule, { bufferLogs: false });

  // `/health` fica fora do prefixo: e o liveness do deploy, publico e sem banco.
  app.setGlobalPrefix('api/v1', { exclude: ['health'] });
  // R2: o Express resolve `req.ip` pela cadeia `X-Forwarded-For` com o numero
  // de saltos confiaveis — descartando o que o cliente inventou. Com 0 (default)
  // o IP e o do socket e o cabecalho nunca e acreditado.
  const express = app.getHttpAdapter().getInstance() as unknown as {
    set(chave: string, valor: unknown): void;
  };
  express.set('trust proxy', env.trustProxyHops);
  app.use(cookieParser());
  // Validacao dos corpos e feita com zod por rota (`dto.ts`): o ValidationPipe
  // do Nest exigiria `class-validator`, dependencia que nao usamos.

  // CORS explicito: lista de origens do ambiente, nunca '*'.
  app.enableCors({
    origin: env.corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: CABECALHOS_PERMITIDOS,
  });

  // Envelope de erro C3 em toda excecao; registrado aqui (e nao no modulo)
  // para que testes sem banco tambem recebam o formato.
  const adapterHost = app.get(HttpAdapterHost);
  app.useGlobalFilters(new ErroHttpFilter(adapterHost));

  const documento = new DocumentBuilder()
    .setTitle('API - Gestao de Residuos')
    .setDescription('Contrato OpenAPI da API municipal de gestao de conteneires de residuos.')
    .setVersion('0.2.0')
    .addCookieAuth('sid')
    .build();
  SwaggerModule.setup('api/v1/docs', app, SwaggerModule.createDocument(app, documento), {
    jsonDocumentUrl: 'api/v1/docs/json',
  });

  return app;
}
