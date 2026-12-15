import 'reflect-metadata';
import { Injectable, Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { PrismaClient } from '@prisma/client';
import { env } from './config/env.instance';
import { usuarioDaUrl } from './config/env';
import { RequestIdInterceptor } from './interceptors/request-id.interceptor';
import { PrismaService } from './prisma/prisma.service';
import { TenantService } from './tenant/tenant.service';

/**
 * Cliente do papel de plataforma (BYPASSRLS), usado SO pelo modulo de
 * plataforma. Fica fora do runtime comum de proposito (arquitetura §4).
 */
@Injectable()
export class PlatformPrismaService extends PrismaClient {
  constructor() {
    const papel = usuarioDaUrl(env.platformDatabaseUrl);
    if (papel !== 'residuos_platform') {
      throw new Error(
        `PlatformPrismaService exige o papel residuos_platform; recebido "${papel ?? '-'}"`,
      );
    }
    super({ datasources: { db: { url: env.platformDatabaseUrl } } });
  }
}

/**
 * Modulo de infraestrutura: cliente Prisma de runtime e de plataforma, requestId
 * e resolucao do tenant. O `TenantInterceptor` e registrado pelo AuthModule
 * (de onde vem o `LEITOR_DE_SESSAO`), para nao criar ciclo de modulos.
 */
@Module({
  providers: [
    PrismaService,
    PlatformPrismaService,
    TenantService,
    { provide: APP_INTERCEPTOR, useClass: RequestIdInterceptor },
  ],
  exports: [PrismaService, PlatformPrismaService, TenantService],
})
export class CommonModule {}
