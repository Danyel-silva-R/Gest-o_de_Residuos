import { Injectable } from '@nestjs/common';
import { Erros } from '../../common/errors/erros';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { TenantContexto } from '../../common/tenant/scope.rules';
import { withTenant } from '../../database/tenant-context';

export interface ConviteDeMembro {
  email: string;
  papel: 'RECEPIONISTA' | 'OPERADOR' | 'SECRETARIO' | 'ADMINISTRADOR_MUNICIPAL';
}

/**
 * Resposta unica do convite (R4/C7): MESMO status e MESMO corpo para e-mail com
 * conta, sem conta ou ja membro. Nao carrega id, status do vinculo nem o
 * e-mail — nada que distinga os casos.
 */
export interface ConviteRegistrado {
  mensagem: string;
}

export const CONVITE_REGISTRADO: ConviteRegistrado = Object.freeze({
  mensagem: 'Convite registrado. Verifique a situacao do membro na lista da organizacao.',
});

@Injectable()
export class MembrosService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Convida um usuario existente para a organizacao DO CONTEXTO. Tudo numa
   * transacao `withTenant`: membro + auditoria caem juntos no rollback.
   * `usuario` e global (P-06): busca por e-mail e depois cria o vinculo.
   *
   * R4/C7: a resposta e UNIFORME. Quem convida recebe sempre o mesmo status e o
   * mesmo corpo — com conta, sem conta ou ja membro. O convite de e-mail sem
   * cadastro fica registrado na auditoria (pendencias de convite), entao a
   * resposta uniforme nao custa informacao operacional.
   */
  async convidar(ctx: TenantContexto, convite: ConviteDeMembro): Promise<ConviteRegistrado> {
    if (!ctx.tenantId || !ctx.userId) {
      throw Erros.proibido();
    }
    const usuario = await this.prisma.usuario.findUnique({
      where: { email: convite.email },
      select: { id: true },
    });

    if (!usuario) {
      // Sem conta: registra a intencao na auditoria (mesmo tenant, mesma
      // transacao) e responde como qualquer outro convite.
      await withTenant(this.prisma, ctx, async (tx) => {
        await tx.auditoria.create({
          data: {
            tenantId: ctx.tenantId ?? '',
            usuarioId: ctx.userId ?? '',
            acao: 'CONVITE_PENDENTE',
            entidade: 'membro_organizacao',
            entidadeId: null,
            dados: { papel: convite.papel },
          },
          select: { id: true },
        });
      });
      return CONVITE_REGISTRADO;
    }

    return withTenant(this.prisma, ctx, async (tx) => {
      const existente = await tx.membroOrganizacao.findFirst({
        where: { tenantId: ctx.tenantId ?? '', usuarioId: usuario.id },
        select: { id: true },
      });
      if (existente) {
        return CONVITE_REGISTRADO;
      }

      const membro = await tx.membroOrganizacao.create({
        data: {
          tenantId: ctx.tenantId ?? '',
          usuarioId: usuario.id,
          papel: convite.papel,
          status: 'CONVIDADO',
          convidadoPorId: ctx.userId,
        },
        select: { id: true, papel: true, status: true, criadoEm: true },
      });

      await tx.auditoria.create({
        data: {
          tenantId: ctx.tenantId,
          usuarioId: ctx.userId,
          acao: 'MEMBRO_CONVIDADO',
          entidade: 'membro_organizacao',
          entidadeId: membro.id,
          dados: { papel: convite.papel },
        },
        select: { id: true },
      });

      return CONVITE_REGISTRADO;
    });
  }
}
