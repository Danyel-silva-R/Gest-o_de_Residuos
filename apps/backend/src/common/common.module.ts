import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { RequestIdInterceptor } from './interceptors/request-id.interceptor';
import { PrismaService } from './prisma/prisma.service';
import { TenantService } from './tenant/tenant.service';

/**
 * Modulo de infraestrutura do runtime HTTP: cliente Prisma do papel
 * `residuos_app` (RLS ativo), requestId e resolucao do tenant. O
 * `TenantInterceptor` e registrado pelo AuthModule (de onde vem o
 * `LEITOR_DE_SESSAO`), para nao criar ciclo de modulos.
 *
 * O cliente de plataforma (BYPASSRLS) NAO esta aqui: vive no `PlatformModule`,
 * fora do grafo do AppModule (C10).
 */
@Module({
  providers: [
    PrismaService,
    TenantService,
    { provide: APP_INTERCEPTOR, useClass: RequestIdInterceptor },
  ],
  exports: [PrismaService, TenantService],
})
export class CommonModule {}
