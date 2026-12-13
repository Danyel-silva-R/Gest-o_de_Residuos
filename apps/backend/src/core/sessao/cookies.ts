import type { Response } from 'express';
import type { Ambiente } from '../../config/env';

/**
 * Nomes dos cookies e opcoes padrao (docs ARQUITETURA_CODIGO secao 6).
 * - HttpOnly sempre: o front nunca le o token pelo JavaScript.
 * - SameSite=Lax: mitiga CSRF de POST entre sites; o CSRF token cobre o resto.
 * - Secure so em producao (HTTPS), conforme o guia.
 */

export const COOKIE_SESSAO = 'sessao';
export const COOKIE_CSRF = 'csrf';
export const CABECALHO_CSRF = 'x-csrf-token';

export interface OpcoesCookie {
  httpOnly: boolean;
  sameSite: 'lax';
  secure: boolean;
  path: string;
  maxAge: number;
}

export function opcoesCookies(ambiente: Ambiente, maxAgeMs: number): OpcoesCookie {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: ambiente.producao,
    path: '/',
    maxAge: maxAgeMs,
  };
}

export function gravarCookiesSessao(
  res: Response,
  ambiente: Ambiente,
  sessao: { token: string; maxAgeMs: number },
  csrf: { token: string; maxAgeMs: number },
): void {
  res.cookie(COOKIE_SESSAO, sessao.token, opcoesCookies(ambiente, sessao.maxAgeMs));
  res.cookie(COOKIE_CSRF, csrf.token, opcoesCookies(ambiente, csrf.maxAgeMs));
}

export function gravarCookie(
  res: Response,
  ambiente: Ambiente,
  nome: string,
  token: string,
  maxAgeMs: number,
): void {
  res.cookie(nome, token, opcoesCookies(ambiente, maxAgeMs));
}

export function limparCookiesSessao(res: Response, ambiente: Ambiente): void {
  res.clearCookie(COOKIE_SESSAO, opcoesCookies(ambiente, 0));
  res.clearCookie(COOKIE_CSRF, opcoesCookies(ambiente, 0));
}

export function lerCookie(cookies: Record<string, unknown>, nome: string): string | undefined {
  const valor = cookies[nome];
  return typeof valor === 'string' && valor.length > 0 ? valor : undefined;
}
