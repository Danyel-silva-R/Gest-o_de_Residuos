import { env } from '../config/env.instance';
import type { RegrasRota, PapelDeOrganizacao } from './scope.rules';
import type { TenantScope } from '../../database/tenant-context';

/** Contexto resolvido para a requisicao (nunca vem do corpo, query ou header). */
export interface RequisicaoAutenticada {
  requestId?: string;
  originalUrl?: string;
  url?: string;
  /**
   * Parametros de rota resolvidos pelo Express (recurso do `Router`, com o
   * mesmo case-folding que ele usa para rotear). E a fonte do `organizationId`
   * (C8/R1) — inferir pelo caminho deixava passar `/ORGANIZATIONS/...`.
   */
  params?: Record<string, string | undefined>;
  /** Query string como o Express a entrega (`req.query`). Nunca autoridade. */
  query?: Record<string, unknown>;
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
/**
 * IP de origem (R2), resolvido com a MESMA regra do Express (`trust proxy`):
 *
 * - `TRUST_PROXY_HOPS=0`: IP do socket; `X-Forwarded-For` nunca e acreditado
 *   (um cliente forjaria `X-Forwarded-For: 1.2.3.4` e escaparia de todo
 *   limite/cota).
 * - `N>0`: a cadeia do cabecalho e `cliente, proxy1, ..., proxyN`. O cliente e
 *   o item a ESQUERDA DO ULTIMO SALTO — o que os proxies confiaveis viram.
 *   Nunca o primeiro item: esse e escrito pelo cliente.
 *
 * `socket.remoteAddress` e o fallback quando o Express ja nao preenche `ip`
 * (ex.: conexao sem socket, como alguns testes).
 */
export function obterIp(requisicao: RequisicaoAutenticada): string {
  const doSocket = requisicao.socket?.remoteAddress ?? null;
  const saltos = env.trustProxyHops;
  if (saltos <= 0) {
    // Zero saltos confiaveis: vale o socket, NUNCA `req.ip`. O Express pode
    // estar configurado com `trust proxy` (fixado no boot) e preencher
    // `req.ip` a partir do cabecalho — que, sem proxy confiavel, e do cliente.
    return limitar(doSocket ?? 'desconhecido');
  }

  const encaminhado = requisicao.headers['x-forwarded-for'];
  const cadeia = (Array.isArray(encaminhado) ? encaminhado.join(',') : (encaminhado ?? ''))
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
  // Indice do cliente: da direita para a esquerda, pulando os saltos confiaveis.
  const indice = cadeia.length - saltos;
  const cliente = indice >= 0 ? cadeia[indice] : undefined;
  return limitar(cliente ?? requisicao.ip ?? doSocket ?? 'desconhecido');
}

/** Um IP plausivel nunca passa de 60 caracteres; o resto e poluicao. */
function limitar(valor: string): string {
  return valor.length > 0 && valor.length <= 60 ? valor : 'desconhecido';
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
