import { Inject, Injectable } from '@nestjs/common';
import { env } from '../../common/config/env.instance';
import { Erros } from '../../common/errors/erros';
import { avaliarBloqueioLogin } from '../../common/security/login-throttle.rules';
import { ARMAZEM_DE_TENTATIVAS, type ArmazemDeTentativas } from './estado';

/** Cadastros aceitos por IP dentro da janela de login (C5). */
export const CADASTROS_POR_IP = 5;

/**
 * Rate limit do `POST /auth/register` por IP (C5).
 *
 * Cada cadastro custa um Argon2id de 64 MiB; sem limite, um script (ou um
 * `while true` bem simples) derruba a API. O contador vive no mesmo armazem de
 * tentativas e expira sozinho, como o do login.
 */
@Injectable()
export class LimiteDeCadastro {
  constructor(@Inject(ARMAZEM_DE_TENTATIVAS) private readonly tentativas: ArmazemDeTentativas) {}

  /** Conta mais um cadastro do IP; estoura 429 quando passa do limite. */
  async consumir(ip: string, agora: Date = new Date()): Promise<void> {
    const janelaMs = env.loginJanelaMinutos * 60_000;
    const chave = `cadastro:${ip}`;
    const registro = await this.tentativas.ler(chave);
    const recentes = registro?.falhas ?? [];

    // `CADASTROS_POR_IP` cadastros passam; o seguinte cai. A janela e podada na
    // escrita: o contador nunca carrega entradas antigas.
    if (recentes.length >= CADASTROS_POR_IP) {
      const avaliacao = avaliarBloqueioLogin(
        recentes.map((data) => data.getTime()),
        agora.getTime(),
        CADASTROS_POR_IP,
        janelaMs,
      );
      throw Erros.muitasTentativas(Math.max(1, avaliacao.retryAfterSegundos));
    }
    await this.tentativas.registrarFalha([chave], agora, janelaMs);
  }
}
