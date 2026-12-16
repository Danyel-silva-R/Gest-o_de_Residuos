import { Injectable } from '@nestjs/common';
import { withPublicScope, withTenant } from '../../database/tenant-context';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { TenantContexto } from '../../common/tenant/scope.rules';

export interface OrganizacaoPublica {
  id: string;
  nome: string;
  slug: string;
  municipio: string;
  uf: string;
}

export interface OrganizacaoDetalhe extends OrganizacaoPublica {
  status: string;
  criadoEm: string;
}

@Injectable()
export class OrganizacoesService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Lista publica (sem sessao): a policy de `organizacao` so libera SELECT de
   * linhas ATIVA no escopo `public`. Sem tenant, nada de RLS e afrouxado.
   */
  async listarPublicas(): Promise<OrganizacaoPublica[]> {
    return withPublicScope(this.prisma, async (tx) => {
      const organizacoes = await tx.organizacao.findMany({
        where: { status: 'ATIVA' },
        orderBy: { nome: 'asc' },
        take: 100,
        select: {
          id: true,
          nome: true,
          slug: true,
          municipio: { select: { nome: true, uf: true } },
        },
      });
      return organizacoes.map((org) => ({
        id: org.id,
        nome: org.nome,
        slug: org.slug,
        municipio: org.municipio.nome,
        uf: org.municipio.uf,
      }));
    });
  }

  /**
   * Organizacao do contexto. As policies de `organizacao` sao permissivas por
   * desenho (linha ATIVA e publica para qualquer escopo), entao o isolamento
   * aqui e explicitado no `where` — fail-closed: sem tenant, nada e devolvido.
   */
  async encontrar(ctx: TenantContexto): Promise<OrganizacaoDetalhe | null> {
    if (!ctx.tenantId) {
      return null;
    }
    return withTenant(this.prisma, ctx, async (tx) => {
      const org = await tx.organizacao.findFirst({
        where: { id: ctx.tenantId ?? '' },
        select: {
          id: true,
          nome: true,
          slug: true,
          status: true,
          criadoEm: true,
          municipio: { select: { nome: true, uf: true } },
        },
      });
      return org
        ? {
            id: org.id,
            nome: org.nome,
            slug: org.slug,
            status: org.status,
            criadoEm: org.criadoEm.toISOString(),
            municipio: org.municipio.nome,
            uf: org.municipio.uf,
          }
        : null;
    });
  }

  /** Membros do tenant DO CONTEXTO (nunca do corpo): RLS exige `app.tenant_id`. */
  async listarMembros(ctx: TenantContexto) {
    return withTenant(this.prisma, ctx, async (tx) => {
      const membros = await tx.membroOrganizacao.findMany({
        where: { tenantId: ctx.tenantId ?? '' },
        orderBy: [{ criadoEm: 'asc' }, { id: 'asc' }],
        take: 100,
        // API_HTTP.md E6: nenhuma resposta municipal traz e-mail (nem CPF, nem
        // telefone). O `email` fica no banco para login, nunca na listagem.
        select: {
          id: true,
          papel: true,
          status: true,
          criadoEm: true,
          usuario: { select: { id: true, nome: true } },
        },
      });
      return membros.map((membro) => ({
        id: membro.id,
        papel: membro.papel,
        status: membro.status,
        criadoEm: membro.criadoEm.toISOString(),
        usuario: membro.usuario,
      }));
    });
  }
}
