import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { PapelDeOrganizacao } from '../../common/tenant/scope.rules';
import type { UsuarioAutenticado } from '../auth/contas.service';

@Injectable()
export class UsuariosService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Perfil do proprio usuario. `usuario` nao tem RLS (P-06), por isso a query
   * e sempre pela chave primaria da sessao; o vinculo ativo (se houver) entra
   * so como dado de apresentacao — nunca decide tenant aqui.
   */
  async perfil(usuarioId: string): Promise<UsuarioAutenticado | null> {
    const usuario = await this.prisma.usuario.findUnique({
      where: { id: usuarioId },
      select: {
        id: true,
        nome: true,
        email: true,
        criadoEm: true,
        vinculos: {
          where: { status: 'ATIVO' },
          orderBy: [{ aceitouEm: 'asc' }, { criadoEm: 'asc' }, { id: 'asc' }],
          take: 1,
          select: { papel: true, tenantId: true, tenant: { select: { status: true } } },
        },
      },
    });
    if (!usuario) {
      return null;
    }
    const vinculo = usuario.vinculos[0];
    return {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      criadoEm: usuario.criadoEm.toISOString(),
      papel: (vinculo?.papel as PapelDeOrganizacao | undefined) ?? null,
      organizationId: vinculo?.tenantId ?? null,
    };
  }
}
