/**
 * Contadores do login. Chaves de um mesmo login:
 *
 * - `email|ip`: 5 falhas travam aquela conta naquele IP;
 * - `conta:email`: a mesma conta de varios IPs tambem para;
 * - `ip:<ip>`: e-mails rotativos do mesmo atacante tambem param.
 *
 * Todos usam `LOGIN_MAX_TENTATIVAS`: um IP de escritorio ainda erra varias
 * senhas antes de cair, e o credential stuffing (um e-mail por tentativa) nao
 * ganha folga por trocar o e-mail.
 */

/** Normaliza o e-mail antes de virar chave de contador (ou de logout). */
export function normalizarEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Chave do contador (e-mail, IP): o lockout da conta nao serve para outro IP. */
export function chaveDeLogin(chave: string, ip: string): string {
  return `${chave}|${ip}`;
}

/** Chave do contador da conta inteira (todos os IPs). */
export function chaveDaConta(chave: string): string {
  return `conta:${chave}`;
}

/** Chave do contador global do IP (pega e-mails rotativos do mesmo atacante). */
export function chaveDoIp(ip: string): string {
  return `ip:${ip}`;
}
