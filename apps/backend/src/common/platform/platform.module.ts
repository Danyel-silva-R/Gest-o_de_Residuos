import 'reflect-metadata';
import { Injectable, Module } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { usuarioDaUrl } from '../config/env';
import { env } from '../config/env.instance';

/**
 * Cliente do papel de plataforma (BYPASSRLS).
 *
 * NUNCA e importado pelo `AppModule` (C10). Quem precisa dele importa
 * `PlatformModule` explicitamente, e essa dependencia fica visivel no import —
 * antes, o `CommonModule` instanciava e exportava este cliente para TODOS os
 * modulos, e qualquer injecao acidental ganhava BYPASSRLS.
 *
 * Uso previsto (etapa 02): provisionamento entre tenants. Nada no runtime HTTP
 * de hoje pode alcancar este provider.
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
 * Modulo do cliente de plataforma. Deliberadamente fora do grafo do
 * `AppModule`: importar este modulo e um evento arquitetural (revisar), nao um
 * default.
 */
@Module({
  providers: [PlatformPrismaService],
  exports: [PlatformPrismaService],
})
export class PlatformModule {}
