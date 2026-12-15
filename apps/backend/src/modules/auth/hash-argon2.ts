import argon2 from 'argon2';
import type { HashDeSenha, ParametrosArgon2 } from './contas.service';

/**
 * Argon2id (padrao do OWASP 2024: 64 MiB, 3 iteracoes, 1 thread). O formato
 * gerado e `$argon2id$v=19$m=65536,t=3,p=1$...` (C5: nunca bcrypt/MD5).
 */
export class HashArgon2 implements HashDeSenha {
  constructor(private readonly custo: ParametrosArgon2) {}

  async gerar(senha: string): Promise<string> {
    return argon2.hash(senha, {
      type: argon2.argon2id,
      memoryCost: this.custo.memoriaKib,
      timeCost: this.custo.iteracoes,
      parallelism: this.custo.paralelismo,
      hashLength: 32,
    });
  }

  async conferir(hash: string, senha: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, senha);
    } catch {
      // Hash em formato antigo/corrompido: nega em vez de estourar 500.
      return false;
    }
  }

  parametros(): ParametrosArgon2 {
    return this.custo;
  }
}
