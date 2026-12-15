import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { TenantContexto } from '../../common/tenant/scope.rules';
import { withTenant } from '../../database/tenant-context';

@Injectable()
export class AuditoriaService {
  constructor(private readonly prisma: PrismaService) {}

  /** Trilha do tenant do contexto (somente leitura; escrita e sempre no caso de uso). */
  async listar(ctx: TenantContexto) {
    return withTenant(this.prisma, ctx, async (tx) => {
      const registros = await tx.auditoria.findMany({
        where: { tenantId: ctx.tenantId ?? '' },
        orderBy: [{ criadoEm: 'desc' }, { id: 'desc' }],
        take: 100,
        select: {
          id: true,
          acao: true,
          entidade: true,
          entidadeId: true,
          criadoEm: true,
          usuario: { select: { id: true, nome: true } },
        },
      });
      return registros.map((registro) => ({
        ...registro,
        criadoEm: registro.criadoEm.toISOString(),
      }));
    });
  }
}
