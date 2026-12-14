import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api/v1', { exclude: ['health'] });

  const porta = Number(process.env.APP_PORT ?? 3001);
  await app.listen(porta);
}

void bootstrap();
