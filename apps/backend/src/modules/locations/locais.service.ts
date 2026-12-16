import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { TenantContexto } from '../../common/tenant/scope.rules';
import { withTenant } from '../../database/tenant-context';

@Injectable()
export class LocaisService {
  constructor(private readonly prisma: PrismaService) {}

  /** Bairros do tenant do contexto (RLS fail-closed: sem `app.tenant_id`, 0 linhas). */
  async listarBairros(ctx: TenantContexto) {
    return withTenant(this.prisma, ctx, async (tx) => {
      const bairros = await tx.bairro.findMany({
        where: { tenantId: ctx.tenantId ?? '', ativo: true },
        orderBy: { nome: 'asc' },
        take: 200,
        select: { id: true, nome: true, codigo: true },
      });
      return bairros.map((bairro) => ({ id: bairro.id, nome: bairro.nome, codigo: bairro.codigo }));
    });
  }
}
