import { Injectable } from '@nestjs/common';
import { ErroDeAplicacao, Erros } from '../../common/errors/erros';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { TenantContexto } from '../../common/tenant/scope.rules';
import { withTenant } from '../../database/tenant-context';

export interface ConviteDeMembro {
  email: string;
  papel: 'RECEPIONISTA' | 'OPERADOR' | 'SECRETARIO' | 'ADMINISTRADOR_MUNICIPAL';
}

/**
 * Resposta unica do convite (C7). Vale para "e-mail sem conta" e para "ja e
 * membro": o admin que convida nao consegue enumerar a plataforma nem
 * distinguir cadastro de vinculo.
 */
function conviteUniforme(): ErroDeAplicacao {
  return Erros.conflito('Convite nao aplicado: verifique o e-mail informado.');
}

@Injectable()
export class MembrosService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Convida um usuario existente para a organizacao DO CONTEXTO. Tudo numa
   * transacao `withTenant`: membro + auditoria caem juntos no rollback.
   * `usuario` e global (P-06): busca por e-mail e depois cria o vinculo.
   */
  async convidar(ctx: TenantContexto, convite: ConviteDeMembro) {
    if (!ctx.tenantId || !ctx.userId) {
      throw Erros.proibido();
    }
    // C7: a resposta NAO pode dizer se o e-mail tem conta (enumeração). Sem
    // conta e "já é membro" devolvem o mesmo 409, com a mesma mensagem e no
    // mesmo formato: quem convida ve so "convite registrado ou pendente".
    const usuario = await this.prisma.usuario.findUnique({
      where: { email: convite.email },
      select: { id: true },
    });
    if (!usuario) {
      throw conviteUniforme();
    }

    return withTenant(this.prisma, ctx, async (tx) => {
      const existente = await tx.membroOrganizacao.findFirst({
        where: { tenantId: ctx.tenantId ?? '', usuarioId: usuario.id },
        select: { id: true },
      });
      if (existente) {
        throw conviteUniforme();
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

      return {
        id: membro.id,
        papel: membro.papel,
        status: membro.status,
        criadoEm: membro.criadoEm.toISOString(),
        // Sem `email` (API_HTTP.md E6): o vinculo sim, os dados pessoais nao.
        usuario: { id: usuario.id },
      };
    });
  }
}
