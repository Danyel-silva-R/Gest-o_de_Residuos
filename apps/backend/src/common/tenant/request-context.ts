import { env } from '../config/env.instance';
import type { RegrasRota, PapelDeOrganizacao } from './scope.rules';
import type { TenantScope } from '../../database/tenant-context';

/** Contexto resolvido para a requisicao (nunca vem do corpo, query ou header). */
export interface RequisicaoAutenticada {
  requestId?: string;
  originalUrl?: string;
  url?: string;
  method?: string;
  ip?: string;
  /** Igual ao Express: `remoteAddress` do socket. */
  socket?: { remoteAddress?: string | undefined };
  cookies?: Record<string, string>;
  headers: Record<string, string | string[] | undefined>;
  /** `true` quando a rota foi marcada com `@RotaPublica()`. */
  rota?: RegrasRota;
  /** Definido pelo AuthGuard. */
  sessao?: { id: string; usuarioId: string; tenantId?: string | null };
  /** Definido pelo TenantInterceptor. */
  ctx?: {
    tenantId: string | null;
    userId: string | null;
    scope: TenantScope;
    papel: PapelDeOrganizacao | null;
  };
}

export interface RespostaHttp {
  /** Um `string` sobrescreve; uma lista vira varios `Set-Cookie` (um por cookie). */
  setHeader(nome: string, valor: string | string[]): void;
}

/**
 * IP de origem (C4: o throttle e por IP).
 *
 * - `TRUST_PROXY` ligado: os primeiros proxies atras dos quais a API roda sao
 *   confiaveis. Para `req.socket.remoteAddress` (loopback do container ou do
 *   teste) ser aceito, o cabecalho precisa dizer que veio de uma rede de
 *   proxies — `X-Forwarded-For` mais proximo primeiro.
 * - Desligado (default): so o socket, nunca o cabecalho do cliente (um atacante
 *   inventaria `X-Forwarded-For: 1.2.3.4` e escaparia de todo limite).
 */
export function obterIp(requisicao: RequisicaoAutenticada): string {
  const doSocket = requisicao.socket?.remoteAddress ?? null;
  if (!env.trustProxy) {
    // `req.ip` do Express so existe quando ele confia no proxy; sem confianca,
    // vale o socket (nunca o cabecalho: um atacante inventaria
    // `X-Forwarded-For: 1.2.3.4` e escaparia de todo limite).
    return requisicao.ip ?? doSocket ?? 'desconhecido';
  }
  const encaminhado = requisicao.headers['x-forwarded-for'];
  const primeiro = (Array.isArray(encaminhado) ? encaminhado[0] : encaminhado)
    ?.split(',')[0]
    ?.trim();
  return primeiro && primeiro.length > 0 && primeiro.length <= 60
    ? primeiro
    : (requisicao.ip ?? doSocket ?? 'desconhecido');
}

export function obterUserAgent(requisicao: RequisicaoAutenticada): string | undefined {
  const valor = requisicao.headers['user-agent'];
  return typeof valor === 'string' ? valor.slice(0, 300) : undefined;
}

/** Contrato de quem le a sessao do cookie (implementado pelo modulo de auth). */
export interface LeitorDeSessao {
  ler(token: string): Promise<{ id: string; usuarioId: string; tenantId?: string | null } | null>;
}

/** Token de sessao do cookie `sid` (`__Host-` em producao, prefixo Secure). */
export const COOKIE_SESSAO = 'sid';
export const COOKIE_CSRF = 'csrf';

export function nomeCookieSessao(seguro: boolean): string {
  return seguro ? `__Host-${COOKIE_SESSAO}` : COOKIE_SESSAO;
}

export function nomeCookieCsrf(seguro: boolean): string {
  return seguro ? `__Host-${COOKIE_CSRF}` : COOKIE_CSRF;
}

export function lerCookie(requisicao: RequisicaoAutenticada, nome: string): string | undefined {
  const valor = requisicao.cookies?.[nome];
  return typeof valor === 'string' && valor.length > 0 ? valor : undefined;
}
