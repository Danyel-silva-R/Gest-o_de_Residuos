import { Injectable, Logger } from '@nestjs/common';
import { env } from '../config/env.instance';
import { PrismaService } from '../prisma/prisma.service';
import type { PapelDeOrganizacao, VinculoAtivo } from './scope.rules';

export type VinculoResolvido = VinculoAtivo;

/** Status em que a prefeitura pode operar (PENDENTE/SUSPENSA/INATIVA cortam). */
export const STATUS_OPERANTE = ['ATIVA'] as const;

@Injectable()
export class TenantService {
  private readonly logger = new Logger(TenantService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Vinculo ATIVO do usuario. Nao existe tenant padrao: se o usuario tem mais
   * de um vinculo, vale a organizacao ATIVA mais antiga (deterministico).
   * Rotas municipais que trazem `organizationId` na URL so aceitam o vinculo
   * cujo tenant coincide — senao 404.
   */
  async resolverVinculo(usuarioId: string): Promise<VinculoResolvido | null> {
    const vinculos = await this.prisma.membroOrganizacao.findMany({
      where: { usuarioId, status: 'ATIVO' },
      orderBy: [{ aceitouEm: 'asc' }, { criadoEm: 'asc' }, { id: 'asc' }],
      select: { tenantId: true, papel: true, tenant: { select: { status: true } } },
      take: 5,
    });
    const vinculo = vinculos.find((item) => item.tenant.status === 'ATIVA') ?? vinculos[0];
    return vinculo
      ? {
          tenantId: vinculo.tenantId,
          papel: vinculo.papel as PapelDeOrganizacao,
          statusOrganizacao: vinculo.tenant.status,
          ativa: vinculo.tenant.status === 'ATIVA',
        }
      : null;
  }

  /**
   * Estado atual de uma organizacao (sempre do banco, nunca do corpo da
   * requisicao). Usado no login: organizacao inativa corta antes de qualquer
   * consulta municipal.
   */
  async statusDaOrganizacao(tenantId: string): Promise<string | null> {
    const organizacao = await this.prisma.organizacao.findFirst({
      where: { id: tenantId },
      select: { status: true },
    });
    return organizacao ? organizacao.status : null;
  }

  /** Diagnostico do boot: registra o papel conectado (nunca a URL com senha). */
  async verificarConexao(): Promise<void> {
    const resultado = await this.prisma.$queryRaw<
      { usuario: string }[]
    >`SELECT current_user AS usuario`;
    const papel = resultado[0] ? resultado[0].usuario : 'desconhecido';
    if (papel !== 'residuos_app') {
      throw new Error('runtime conectado com papel incorreto: ' + papel);
    }
    this.logger.log('banco responde; papel de runtime ' + papel);
  }

  /** Configuracao validada (cookie Secure, TTL de sessao, etc.). */
  get ambiente(): typeof env {
    return env;
  }
}
