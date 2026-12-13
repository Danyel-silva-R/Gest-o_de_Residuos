import { avaliarTentativas, type DecisaoTentativas } from '../../core/seguranca/seguranca.regras';

/**
 * Regras puras do modulo auth. O relogio entra por parametro.
 */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizarEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function emailValido(email: string): boolean {
  return EMAIL.test(email);
}

/** Senha minima: 8 caracteres. Nao impor formato reduz o espaco de busca. */
export const TAMANHO_MINIMO_SENHA = 8;

export function senhaForte(senha: string): boolean {
  return senha.length >= TAMANHO_MINIMO_SENHA && senha.length <= 128;
}

export interface ConfigLimiteLogin {
  limite: number;
  janelaMinutos: number;
}

export function avaliarLimiteLogin(
  tentativas: { quando: Date }[],
  config: ConfigLimiteLogin,
  agora: Date,
): DecisaoTentativas {
  return avaliarTentativas(tentativas, config, agora);
}

export type ResultadoRecuperacao =
  { ok: true } | { ok: false; motivo: 'inexistente' | 'expirado' | 'usado' };

/**
 * Token de recuperacao vale uma vez e expira. Usado ou expirado responde 400
 * (mesmo codigo), para nao revelar qual dos dois aconteceu.
 */
export function validarTokenRecuperacao(
  token: { expiraEm: Date; usadaEm: Date | null } | null,
  agora: Date,
): ResultadoRecuperacao {
  if (!token) {
    return { ok: false, motivo: 'inexistente' };
  }
  if (token.usadaEm) {
    return { ok: false, motivo: 'usado' };
  }
  if (token.expiraEm.getTime() <= agora.getTime()) {
    return { ok: false, motivo: 'expirado' };
  }
  return { ok: true };
}

export function expiracaoRecuperacao(agora: Date, minutos: number): Date {
  return new Date(agora.getTime() + minutos * 60_000);
}

export function expiracaoSessao(agora: Date, horas: number): Date {
  return new Date(agora.getTime() + horas * 3_600_000);
}
