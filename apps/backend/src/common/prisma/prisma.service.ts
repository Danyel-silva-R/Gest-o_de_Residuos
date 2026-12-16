import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient, type Prisma } from '@prisma/client';
import { env } from '../config/env.instance';
import { usuarioDaUrl } from '../config/env';

export const PAPEL_RUNTIME = 'residuos_app';

/** Opcoes do cliente de runtime (apenas a URL: o papel e validado no boot). */
export function opcoesDoClienteDeRuntime(
  url: string = env.databaseUrl,
): Prisma.PrismaClientOptions {
  const papel = usuarioDaUrl(url);
  if (papel !== PAPEL_RUNTIME) {
    // Segunda barreira: mesmo que alguem construa o cliente na mao.
    throw new Error(`Runtime exige o papel ${PAPEL_RUNTIME}; recebido "${papel ?? '-'}"`);
  }
  return {
    log: env.logLevel === 'debug' ? ['warn', 'error'] : ['error'],
    datasources: { db: { url } },
  };
}

/**
 * Cliente de runtime da API: conecta com `DATABASE_URL` (papel `residuos_app`,
 * RLS ativa). Nunca use este cliente dentro de `withTenant`: ali vale o `tx`.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super(opcoesDoClienteDeRuntime());
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
    this.logger.log(`conexao com o banco aberta (papel ${PAPEL_RUNTIME})`);
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
