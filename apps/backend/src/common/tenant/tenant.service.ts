import { Injectable, Logger } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { withTenant, type TenantContext } from '../../database/tenant-context';
import { env } from '../config/env.instance';
import { PrismaService } from '../prisma/prisma.service';
import type { PapelDeOrganizacao, VinculoAtivo } from './scope.rules';

export type VinculoResolvido = VinculoAtivo;

/** Status em que a prefeitura pode operar (PENDENTE/SUSPENSA/INATIVA cortam). */
export const STATUS_OPERANTE = ['ATIVA'] as const;

/**
 * `membro_organizacao` tem RLS e `usuario` e global (P-06): o vinculo do
 * usuario e lido SEMPRE dentro de `withTenant` (escopo `citizen`, sem tenant),
 * porque a policy depende de `app.tenant_id` definido na transacao.
 */
@Injectable()
export class TenantService {
  private readonly logger = new Logger(TenantService.name);

  /** Tenants conhecidos por usuario (cache do login) — so candidatos, nunca autoridade. */
  private readonly vinculosConhecidos = new Map<string, string[]>();

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Vinculos ATIVOS do usuario. `membro_organizacao` isola por tenant, logo
   * NAO existe leitura do vinculo sem um tenant candidato. Candidatos: a
   * organizacao da URL, os tenants conhecidos do login (`vinculosConhecidos`)
   * e as organizacoes que o app enxerga. Cada candidato e conferido no banco,
   * na MESMA transacao do handler.
   *
   * A conferencia entra com o contexto de PERSONALIDADE (`staff` com
   * `app.user_id` e, opcionalmente, `app.tenant_id`) e SEMPRE dentro de
   * `withTenant`: a policy de `membro_organizacao` exige `app.current_user()`.
   * Antes o contexto era `{ tenantId: null, userId }`, o que resolvia o
   * vinculo a partir de uma transacao sem `app.user_id` definido — o cidadao
   * nunca era reconhecido e o vinculo saia `null` (causa do D4).
   *
   * `tenantDoContexto` e o tenant aplicado ANTES do laco e RESTAURADO ao sair:
   * `set_config` e local da TRANSACAO, nao da consulta. Sem a restauracao o
   * ultimo candidato varrido virava o `app.tenant_id` de tudo o que o handler
   * fizesse depois — e o `ctx.tenantId` comparado pelo `criar` oscilava
   * conforme quais organizacoes a varredura encontrou.
   */
  async membrosAtivos(
    usuarioId: string,
    candidatos: readonly (string | null | undefined)[] = [],
    limite = 5,
    tenantDoContexto: string | null = null,
  ) {
    return withTenant(
      this.prisma,
      { tenantId: tenantDoContexto, userId: usuarioId, scope: 'staff' },
      async (tx) => {
        const conhecidos = this.vinculosConhecidos.get(usuarioId) ?? [];
        // A policy de `organizacao` libera o SELECT das ATIVA a qualquer escopo
        // (cadastro publico); as demais precisam entrar como candidatas
        // explicitas (URL) ou conhecidas do login.
        const organizacoes = await tx.organizacao.findMany({
          select: { id: true },
          take: 500,
        });
        const lista = [
          ...new Set(
            [...candidatos, ...conhecidos, ...organizacoes.map((org) => org.id)].filter(
              (valor): valor is string => typeof valor === 'string' && valor.length > 0,
            ),
          ),
        ];
        const visiveis = new Map<string, VinculoResolvido>();
        try {
          for (const candidato of lista) {
            await tx.$executeRaw`SELECT set_config('app.tenant_id', ${candidato}, true)`;
            const encontrados = await tx.membroOrganizacao.findMany({
              where: { usuarioId, status: 'ATIVO' },
              orderBy: [{ aceitouEm: 'asc' }, { criadoEm: 'asc' }, { id: 'asc' }],
              select: { tenantId: true, papel: true, tenant: { select: { status: true } } },
              take: limite,
            });
            for (const vinculo of encontrados) {
              visiveis.set(vinculo.tenantId, {
                tenantId: vinculo.tenantId,
                papel: vinculo.papel as PapelDeOrganizacao,
                statusOrganizacao: vinculo.tenant.status,
                ativa: (STATUS_OPERANTE as readonly string[]).includes(vinculo.tenant.status),
              });
            }
          }
          return [...visiveis.values()];
        } finally {
          // Restaura o tenant de ENTRADA ('' = nulo): quem chamou compara este
          // valor com o corpo; o ultimo candidato nao pode vazar para fora.
          await tx.$executeRaw`SELECT set_config('app.tenant_id', ${tenantDoContexto ?? ''}, true)`;
        }
      },
    );
  }

  /**
   * Tenants em que o cidadao PEDIU coleta, deduzidos sem nada escolhido pelo
   * cliente.
   *
   * A RLS de `solicitacao` exige `tenant_id = app.current_tenant()`, logo a
   * leitura so mostra linhas DENTRO de um tenant — nao existe "listar sem
   * tenant". Os candidatos saem do cadastro publico (`organizacao` ATIVA,
   * policy `organizacao_publica_ativa`); para cada um, `set_config` LOCAL da
   * transacao aplica `app.tenant_id` e a consulta seguinte ja enxerga o
   * tenant. Fica confirmado o tenant em que existe `solicitacao` do proprio
   * cidadao: a linha dele e a prova, e nenhum id veio do cliente.
   *
   * Entra sem tenant (o que se procura e justamente qual e) e SAI restaurando
   * `app.tenant_id` ao valor de entrada (`''` = nulo), ao fim da varredura.
   */
  async tenantsDoCidadao(usuarioId: string): Promise<string[]> {
    return withTenant(
      this.prisma,
      { tenantId: null, userId: usuarioId, scope: 'citizen' },
      async (tx) => {
        const organizacoes = await tx.organizacao.findMany({ select: { id: true }, take: 500 });
        const confirmados: string[] = [];
        try {
          for (const { id } of organizacoes) {
            await tx.$executeRaw`SELECT set_config('app.tenant_id', ${id}, true)`;
            const linha = await tx.solicitacao.findFirst({
              where: { cidadaoId: usuarioId },
              select: { id: true },
            });
            if (linha) {
              confirmados.push(id);
            }
          }
          return confirmados;
        } finally {
          await tx.$executeRaw`SELECT set_config('app.tenant_id', '', true)`;
        }
      },
    );
  }

  /**
   * Guarda os tenants em que o usuario tem vinculo ATIVO (cache do ultimo
   * login). NUNCA e autoridade: todo candidato e reconferido no banco contra
   * `membro_organizacao` antes de qualquer consulta municipal.
   */
  registrarVinculos(
    usuarioId: string,
    vinculos: readonly VinculoResolvido[],
    extras: readonly string[] = [],
  ): void {
    const tenants = vinculos
      .map((vinculo) => vinculo.tenantId)
      .filter((tenantId): tenantId is string => tenantId !== null);
    this.vinculosConhecidos.set(usuarioId, [...new Set([...tenants, ...extras])]);
  }

  /** Executa `fn` com o contexto de tenant aplicado na MESMA transacao das
   * consultas (recebe o `tx`): RLS e `set_config(..., true)` sao locais da
   * transacao — nunca reaproveite o `tx` fora do callback.
   */
  comContexto<T>(ctx: TenantContext, fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return withTenant(this.prisma, ctx, fn);
  }

  /**
   * Vinculo ATIVO do usuario. Nao existe tenant padrao: se o usuario tem mais
   * de um vinculo, vale a organizacao ATIVA mais antiga (deterministico).
   * Rotas municipais que trazem `organizationId` na URL so aceitam o vinculo
   * cujo tenant coincide — senao 404.
   */
  async resolverVinculo(
    usuarioId: string,
    candidatos: readonly (string | null | undefined)[] = [],
  ): Promise<VinculoResolvido | null> {
    const vinculos = await this.membrosAtivos(usuarioId, candidatos);
    return vinculos.find((item) => item.ativa) ?? vinculos[0] ?? null;
  }

  /**
   * Organizacoes em que o usuario tem vinculo ATIVO, com o estado atual.
   * Usado no login: se TODOS os vinculos estao em organizacao que nao opera,
   * a sessao e cortada com 403 antes de qualquer consulta municipal.
   */
  async vinculosAtivos(usuarioId: string): Promise<VinculoResolvido[]> {
    return this.membrosAtivos(usuarioId, [], 50);
  }

  /**
   * Vinculos ATIVOS do usuario para o login (lista completa). Cada vinculo e
   * conferido em `membro_organizacao` sob o tenant candidato — nunca a partir
   * do corpo da requisicao.
   */
  async vinculosDoUsuario(
    usuarioId: string,
    candidatos: readonly (string | null | undefined)[] = [],
  ): Promise<VinculoResolvido[]> {
    return this.membrosAtivos(usuarioId, candidatos, 50);
  }

  /**
   * Organizacao por id ou slug, como CANDIDATA de tenant no login. Sob RLS so
   * as ATIVA sao legiveis; as INATIVA aparecem apenas porque `organizacao`
   * aceita leitura no escopo staff para o proprio tenant.
   */
  /**
   * Organizacao por id ou slug, como CANDIDATA de tenant no login. A leitura
   * vai SEMPRE dentro de `withTenant` com o proprio id conhecido da dica:
   * a policy `organizacao_tenant` (`id = app.current_tenant()`) libera a linha
   * INATIVA, e a `organizacao_publica_ativa` cobre o resto. Sem tenant nao ha
   * leitura (fail-closed) — por isso o slug e procurado sob o contexto do id
   * quando ele vem junto.
   */
  async organizacaoPorIdOuSlug(
    valor: string | null,
    idConhecido: string | null = null,
  ): Promise<{ id: string } | null> {
    const procurado = valor?.trim();
    if (!procurado) {
      return null;
    }
    const ehUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      procurado,
    );
    const candidato = idConhecido ?? (ehUuid ? procurado : null);
    if (!candidato) {
      // Sem id nao existe contexto de tenant: so o cadastro publico (ATIVA).
      return this.prisma.organizacao.findFirst({
        where: { slug: procurado, status: 'ATIVA' },
        select: { id: true },
      });
    }
    return withTenant(
      this.prisma,
      { tenantId: candidato, userId: null, scope: 'staff' },
      async (tx) => {
        const encontrada = await tx.organizacao.findFirst({
          where: ehUuid ? { id: procurado } : { slug: procurado },
          select: { id: true },
        });
        return encontrada ? { id: encontrada.id } : null;
      },
    );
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
