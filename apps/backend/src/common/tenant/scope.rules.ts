import type { OrganizacaoStatus } from '@prisma/client';
import type { TenantScope } from '../../database/tenant-context';

export interface TenantContexto {
  tenantId: string | null;
  userId: string | null;
  scope: TenantScope;
  papel: PapelDeOrganizacao | null;
}

export interface VereditoRequisicao {
  permitido: boolean;
  /** 401 sem sessao; 404 organizacao da URL fora do vinculo; 403 inativa/sem papel. */
  status: 200 | 401 | 403 | 404;
  motivo: 'SEM_SESSAO' | 'SEM_VINCULO' | 'ORGANIZACAO_INATIVA' | 'PAPEL' | 'ORG_URL' | null;
}

export interface RegrasRota {
  publica: boolean;
  /** Rota do cidadao: escopo `citizen` sobre o proprio usuario, sem tenant municipal. */
  escopoSemTenant: boolean;
  /** Papeis exigidos. Lista vazia = rota apenas autenticada (cidadao ou servidor). */
  roles: readonly string[];
}

/** Papeis do enum `MembroPapel` do banco (nomes iguais de proposito). */
export type PapelDeOrganizacao =
  'RECEPIONISTA' | 'OPERADOR' | 'SECRETARIO' | 'ADMINISTRADOR_MUNICIPAL' | 'SUPERADMINISTRADOR';

export const PAPEIS: readonly PapelDeOrganizacao[] = [
  'RECEPIONISTA',
  'OPERADOR',
  'SECRETARIO',
  'ADMINISTRADOR_MUNICIPAL',
  'SUPERADMINISTRADOR',
];

export const ROTA_PADRAO: RegrasRota = { publica: false, escopoSemTenant: false, roles: [] };

export interface VinculoAtivo {
  tenantId: string | null;
  papel: PapelDeOrganizacao | null;
  ativa: boolean;
  statusOrganizacao?: OrganizacaoStatus | null;
}

/**
 * Decide o escopo da requisicao a partir do vinculo ativo (fail-closed):
 * - rota publica -> `public`, sem tenant e sem usuario;
 * - rota do cidadao -> `citizen` com o proprio usuario, sem tenant;
 * - rota municipal com vinculo ativo -> `staff` no tenant do vinculo;
 * - sem vinculo -> nenhum tenant (o guard barra, nunca existe tenant padrao).
 *
 * Organizacao da URL diferente do vinculo do usuario (ou usuario sem vinculo):
 * 404 — nunca 403 nem 200, para nao revelar que a organizacao existe.
 */
export function decidirEscopo(
  regras: RegrasRota,
  sessao: { usuarioId: string } | null,
  vinculo: VinculoAtivo | null,
  organizationIdDaUrl: string | null,
): { veredito: VereditoRequisicao; ctx: TenantContexto | null } {
  if (regras.publica) {
    return {
      veredito: { permitido: true, status: 200, motivo: null },
      ctx: { tenantId: null, userId: null, scope: 'public', papel: null },
    };
  }

  if (!sessao) {
    return SEM({ permitido: false, status: 401, motivo: 'SEM_SESSAO' });
  }

  const vinculoAtivo = vinculo?.tenantId !== null && vinculo?.ativa ? vinculo : null;

  if (organizationIdDaUrl) {
    // A URL e um FILTRO sobre os vinculos: quem nao tem vinculo nenhum recebe
    // 403 (nada a filtrar); quem tem vinculo em OUTRA organizacao recebe 404,
    // nunca 403 sobre a existente — nao revelar que ela existe.
    if (!vinculo?.tenantId) {
      return SEM({
        permitido: false,
        status: 403,
        motivo: regras.escopoSemTenant ? 'PAPEL' : 'SEM_VINCULO',
      });
    }
    if (organizationIdDaUrl !== vinculo.tenantId) {
      return SEM({ permitido: false, status: 404, motivo: 'ORG_URL' });
    }
  }

  if (regras.escopoSemTenant) {
    if (regras.roles.length > 0 && !vinculoAtivo) {
      return SEM({ permitido: false, status: 403, motivo: 'PAPEL' });
    }
    return {
      veredito: { permitido: true, status: 200, motivo: null },
      ctx: { tenantId: null, userId: sessao.usuarioId, scope: 'citizen', papel: null },
    };
  }

  if (!vinculo?.tenantId) {
    return SEM({ permitido: false, status: 403, motivo: 'SEM_VINCULO' });
  }

  if (!vinculo.ativa) {
    return SEM({ permitido: false, status: 403, motivo: 'ORGANIZACAO_INATIVA' });
  }

  const ctx: TenantContexto = {
    tenantId: vinculo.tenantId,
    userId: sessao.usuarioId,
    scope: 'staff',
    papel: ehPapel(vinculo.papel) ? vinculo.papel : null,
  };

  // Matriz papel -> acao PENDENTE (P-01): sem lista explicita de papeis, nega.
  if (!ctx.papel || !regras.roles.includes(ctx.papel)) {
    return SEM({ permitido: false, status: 403, motivo: 'PAPEL' });
  }
  return { veredito: { permitido: true, status: 200, motivo: null }, ctx };
}

function SEM(veredito: VereditoRequisicao): { veredito: VereditoRequisicao; ctx: null } {
  return { veredito, ctx: null };
}

export function ehPapel(valor: string | null | undefined): valor is PapelDeOrganizacao {
  return typeof valor === 'string' && (PAPEIS as readonly string[]).includes(valor);
}

const FORMATO_DE_UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** O segmento e um UUID que a API pode aceitar (versao 1-8, variante RFC 4122)? */
export function ehUuid(valor: string | null | undefined): boolean {
  return typeof valor === 'string' && FORMATO_DE_UUID.test(valor);
}

/** Segmentos fixos de `/organizations/...` que nao sao id (`/public`). */
const SEGMENTOS_RESERVADOS = new Set(['public', 'publicas', 'ativas']);

/**
 * `organizationId` da URL, lido do PARAMETRO DE ROTA resolvido pelo Express
 * (R1/C8) — nunca inferido do caminho.
 *
 * A versao anterior casava `/organizations/([^/]+)` no `originalUrl`, com
 * regex case-sensitive. O roteador do Express e case-insensitive: em
 * `/api/v1/ORGANIZATIONS/nao-e-uuid/members` a rota casava, o regex devolvia
 * `null`, a checagem era PULADA e o chamador recebia 200 com os proprios dados.
 * `requisicao.params` vem do proprio `Router`, com o mesmo case-folding que ele
 * usa para decidir a rota — nao ha como divergir.
 *
 * Devolve `null` quando a rota nao tem o parametro. Rota com segmento fixo
 * (`/organizations/public`) resolve outro handler: o parametro nem existe.
 */
export function organizationIdDaUrl(
  parametros: Record<string, string | undefined> | undefined,
): string | null {
  const valor = parametros?.['organizationId'];
  return typeof valor === 'string' && valor.length > 0 ? valor : null;
}

/**
 * Um segmento que deveria ser id e nao e UUID canonico — `/i`, qualquer caixa
 * (o roteador do Express tambem ignora a caixa).
 */
export function organizationIdInvalido(
  parametros: Record<string, string | undefined> | undefined,
): boolean {
  const valor = organizationIdDaUrl(parametros);
  if (valor === null) {
    return false;
  }
  const canonico = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return !canonico.test(valor) || SEGMENTOS_RESERVADOS.has(valor.toLowerCase());
}
