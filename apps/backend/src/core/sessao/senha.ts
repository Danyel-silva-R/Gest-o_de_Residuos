import argon2 from 'argon2';
import { env } from '../../config/env';

/**
 * Hash de senha: Argon2id (pacote `argon2`, bindings nativos, custo zero).
 * Com os defaults (64 MiB, t=3, p=1) cada hash leva algumas centenas de ms.
 * Nenhuma funcao aqui registra senha ou hash em log.
 */

export interface CustoArgon2 {
  memoriaKib: number;
  iteracoes: number;
  paralelismo: number;
}

export function custoPadrao(): CustoArgon2 {
  return env().argon2;
}

export async function gerarHashSenha(
  senha: string,
  custo: CustoArgon2 = custoPadrao(),
): Promise<string> {
  return argon2.hash(senha, {
    type: argon2.argon2id,
    memoryCost: custo.memoriaKib,
    timeCost: custo.iteracoes,
    parallelism: custo.paralelismo,
  });
}

/** Nunca lanca: hash corrompido ou formato desconhecido vale como senha errada. */
export async function conferirSenha(hash: string, senha: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, senha);
  } catch {
    return false;
  }
}

/** O hash guardado e Argon2id? (a resposta HTTP nunca devolve o hash) */
export function ehHashArgon2id(hash: string): boolean {
  return /^\$argon2id\$v=19\$/.test(hash);
}
