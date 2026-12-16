import {
  BadRequestException,
  CallHandler,
  ExecutionContext,
  Inject,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Observable } from 'rxjs';
import { Erros } from '../errors/erros';
import {
  decidirEscopo,
  organizationIdInvalido,
  organizationIdDaUrl,
  ROTA_PADRAO,
  type RegrasRota,
} from './scope.rules';
import {
  COOKIE_CSRF,
  COOKIE_SESSAO,
  lerCookie,
  type RequisicaoAutenticada,
} from './request-context';
import type { LeitorDeSessao } from './sessao.contrato';
import { METADADO_ROTA } from './rota.decorators';
import { TenantService } from './tenant.service';

/**
 * Dependencia do interceptor: quem sabe ler a sessao do cookie. O modulo de
 * auth registra este provider (evita dependencia circular).
 */
export const LEITOR_DE_SESSAO = Symbol('LEITOR_DE_SESSAO');

/**
 * Dependencia do interceptor: quem sabe conferir o cookie CSRF (inclusive a
 * assinatura HMAC). Registrado por `AuthModule`, que e dono do `CsrfService`.
 */
export const VERIFICADOR_DE_CSRF = Symbol('VERIFICADOR_DE_CSRF');

export interface VerificadorDeCsrf {
  /** `true` somente se cookie e cabecalho batem E a assinatura e do servidor. */
  conferir(cookie: string | undefined, cabecalho: string | undefined): boolean;
}

const METODOS_QUE_MUDAM_DADOS = ['POST', 'PUT', 'PATCH', 'DELETE'];

/**
 * Coracao do isolamento: resolve `req.ctx` a partir do vinculo ATIVO do
 * usuario autenticado. Nunca do corpo, nunca de query string, nunca de header.
 *
 * - Sem sessao e em rota privada: 401.
 * - `organizationId` da URL diferente do vinculo, ou sem vinculo: 404.
 * - Organizacao inativa ou papel fora da allowlist: 403 (fail-closed, P-01).
 * - Nenhum tenant padrao: sem vinculo, `ctx.tenantId` e `null` e o guard barra.
 */
@Injectable()
export class TenantInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly tenantService: TenantService,
    @Inject(LEITOR_DE_SESSAO) private readonly leitorDeSessao: LeitorDeSessao,
    @Inject(VERIFICADOR_DE_CSRF) private readonly verificadorDeCsrf: VerificadorDeCsrf,
  ) {}

  async intercept(contexto: ExecutionContext, proximo: CallHandler): Promise<Observable<unknown>> {
    if (contexto.getType() !== 'http') {
      return proximo.handle();
    }

    const requisicao = contexto.switchToHttp().getRequest<RequisicaoAutenticada>();
    const regras = this.regrasDaRota(contexto);
    requisicao.rota = regras;

    const token = lerCookie(requisicao, this.nomeSessao());
    const lida = token ? await this.leitorDeSessao.ler(token) : null;
    const sessao = lida ? { ...lida } : null;
    if (sessao) {
      requisicao.sessao = sessao;
    }

    // `membro_organizacao` tem RLS por tenant: a consulta precisa de um
    // candidato a tenant (o da URL e, na falta dele, o ativo da sessao). O
    // vinculo devolvido e o que sera aplicado as consultas do handler.
    // C8/R1: o `organizationId` vem do PARAMETRO DE ROTA do Express (mesmo
    // case-folding do roteador). Se existe e nao e UUID canonico, 404 ANTES de
    // qualquer consulta — antes a comparacao era pulada e um segmento
    // inventado (ou em maiusculas) devolvia os dados do proprio chamador.
    const orgDaUrl = organizationIdDaUrl(requisicao.params);
    if (organizationIdInvalido(requisicao.params)) {
      throw Erros.naoEncontrado('Organizacao nao encontrada.');
    }
    // D4: a rota do cidadao nao tem organizacao na URL, e `resolverVinculo`
    // so confere CANDIDATOS. O `organizationId` da query e candidato (nunca o
    // corpo) e so vale se for um vinculo real do usuario.
    const orgDaConsulta = requisicao.query?.organizationId;
    const candidatos: (string | null)[] = [
      orgDaUrl,
      sessao?.tenantId ?? null,
      regras.escopoSemTenant && typeof orgDaConsulta === 'string' ? orgDaConsulta : null,
    ];
    const vinculo = sessao
      ? await this.tenantService.resolverVinculo(sessao.usuarioId, candidatos)
      : null;
    if (vinculo) {
      requisicao.sessao = { ...sessao!, tenantId: vinculo.tenantId };
    }

    // Rota do cidadao: o tenant do contexto so pode sair das SOLICITACOES do
    // proprio usuario (`tenantsDoCidadao`), nunca do cliente. E filtro, nao
    // autorizacao: quem decide o cidadao e a sessao (`userId`) e, na escrita, o
    // `organizationId` do corpo; as duas camadas de RLS seguem valendo.
    const tenantsDoCidadao =
      sessao && regras.escopoSemTenant
        ? await this.tenantService.tenantsDoCidadao(sessao.usuarioId)
        : [];
    const tenantDoContexto = this.escolherTenant(tenantsDoCidadao, [
      typeof orgDaConsulta === 'string' ? orgDaConsulta : null,
      vinculo?.tenantId ?? null,
    ]);

    const { veredito, ctx } = decidirEscopo(regras, sessao, vinculo, orgDaUrl);

    if (ctx && ctx.scope === 'citizen') {
      ctx.tenantId = tenantDoContexto;
    }

    if (ctx) {
      requisicao.ctx = ctx;
    }

    if (!veredito.permitido) {
      if (veredito.status === 401) {
        throw Erros.naoAutenticado();
      }
      if (veredito.status === 404) {
        throw Erros.naoEncontrado('Organizacao nao encontrada.');
      }
      if (veredito.motivo === 'ORGANIZACAO_INATIVA') {
        throw Erros.organizacaoInativa();
      }
      throw Erros.proibido();
    }

    // CSRF vale para TODA escrita, inclusive nas rotas publicas de auth
    // (login e cadastro tambem sao alvo de CSRF).
    if (METODOS_QUE_MUDAM_DADOS.includes(requisicao.method ?? '') && !this.csrfValido(requisicao)) {
      throw Erros.csrfInvalido();
    }

    return proximo.handle();
  }

  /**
   * Tenant do contexto de leitura do cidadao: a preferencia (`?organizationId=`)
   * so vale se estiver entre os tenants dele; senao, o vinculo do handler e,
   * por fim, o primeiro tenant dele. Sem nenhum: `null` (fail-closed, a RLS
   * devolve vazio).
   */
  private escolherTenant(
    reais: readonly string[],
    preferencias: readonly (string | null | undefined)[],
  ): string | null {
    for (const preferido of preferencias) {
      if (preferido && reais.includes(preferido)) {
        return preferido;
      }
    }
    return reais[0] ?? null;
  }

  private regrasDaRota(contexto: ExecutionContext): RegrasRota {
    const metadado = this.reflector.getAllAndOverride<RegrasRota>(METADADO_ROTA, [
      contexto.getHandler(),
      contexto.getClass(),
    ]);
    return metadado ?? { ...ROTA_PADRAO, roles: [] };
  }

  /** Producao exige cookie `Secure` (e portanto `__Host-`). */
  private seguro(): boolean {
    return this.tenantService.ambiente.cookieSeguro;
  }

  /**
   * CSRF: o cookie `csrf` precisa existir, o cabecalho `X-CSRF-Token` precisa ser
   * exatamente o valor dele (double submit) **e** o token precisa carregar a
   * assinatura HMAC do servidor (`CsrfService.conferir`). Sem valor ou com
   * assinatura invalida: 403 e nada e gravado — o guard corta antes do controller.
   */
  csrfValido(requisicao: RequisicaoAutenticada): boolean {
    const cookie = lerCookie(requisicao, this.nomeCsrf());
    const cabecalho = requisicao.headers['x-csrf-token'];
    return this.verificadorDeCsrf.conferir(
      cookie,
      typeof cabecalho === 'string' ? cabecalho.trim() : undefined,
    );
  }

  nomeCsrf(): string {
    return this.seguro() ? `__Host-${COOKIE_CSRF}` : COOKIE_CSRF;
  }

  nomeSessao(): string {
    return this.seguro() ? `__Host-${COOKIE_SESSAO}` : COOKIE_SESSAO;
  }
}

export function lerJson<T>(valor: unknown): T {
  if (typeof valor !== 'object' || valor === null) {
    throw new BadRequestException('Corpo JSON obrigatorio.');
  }
  return valor as T;
}
