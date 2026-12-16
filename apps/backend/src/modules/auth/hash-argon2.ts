import argon2 from 'argon2';
import type { HashDeSenha, ParametrosArgon2 } from './contas.service';

/**
 * Quantos Argon2id rodam ao mesmo tempo no processo.
 *
 * Cada hash reserva 64 MiB: sem teto, 20 cadastros simultaneos pedem ~1,3 GB e
 * o container morre (C5). Os demais pedidos esperam a vez (fila simples, sem
 * timer — quem chega depois e atendido assim que um vaga libera).
 */
export const CONCORRENCIA_ARGON2 = 4;

/**
 * Argon2id (padrao do OWASP 2024: 64 MiB, 3 iteracoes, 1 thread). O formato
 * gerado e `$argon2id$v=19$m=65536,t=3,p=1$...` (C5: nunca bcrypt/MD5).
 */
export class HashArgon2 implements HashDeSenha {
  private emAndamento = 0;
  private readonly espera: (() => void)[] = [];

  constructor(
    private readonly custo: ParametrosArgon2,
    private readonly concorrencia: number = CONCORRENCIA_ARGON2,
  ) {}

  async gerar(senha: string): Promise<string> {
    return this.comVaga(() =>
      argon2.hash(senha, {
        type: argon2.argon2id,
        memoryCost: this.custo.memoriaKib,
        timeCost: this.custo.iteracoes,
        parallelism: this.custo.paralelismo,
        hashLength: 32,
      }),
    );
  }

  async conferir(hash: string, senha: string): Promise<boolean> {
    return this.comVaga(async () => {
      try {
        return await argon2.verify(hash, senha);
      } catch {
        // Hash em formato antigo/corrompido: nega em vez de estourar 500.
        return false;
      }
    });
  }

  parametros(): ParametrosArgon2 {
    return this.custo;
  }

  /** Quantos hashes estao na CPU agora (os testes observam o teto). */
  get ativos(): number {
    return this.emAndamento;
  }

  private async comVaga<T>(tarefa: () => Promise<T>): Promise<T> {
    while (this.emAndamento >= this.concorrencia) {
      await new Promise<void>((liberar) => this.espera.push(liberar));
    }
    this.emAndamento += 1;
    try {
      return await tarefa();
    } finally {
      this.emAndamento -= 1;
      this.espera.shift()?.();
    }
  }
}
