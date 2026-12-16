import { Inject, Injectable } from '@nestjs/common';
import { env } from '../../common/config/env.instance';
import { Erros } from '../../common/errors/erros';
import { avaliarBloqueioLogin } from '../../common/security/login-throttle.rules';
import { ARMAZEM_DE_TENTATIVAS, type ArmazemDeTentativas } from './estado';

/** Cadastros aceitos por IP dentro da janela de login (C5). */
export const CADASTROS_POR_IP = 5;

/**
 * Corpos invalidos aceitos por IP na mesma janela (R5). Bem mais largo: quem
 * digitou a senha errada varias vezes precisa poder se cadastrar. So existe para
 * a rota ter um teto de requisicoes — validar e barato, nao abre Argon2id.
 */
export const CADASTROS_INVALIDOS_POR_IP = 30;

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
    await this.contar(`cadastro:${ip}`, CADASTROS_POR_IP, agora);
  }

  /**
   * Conta um corpo invalido (nunca chega ao Argon2id). Limite mais largo, e o
   * 429 so aparece depois de muitas tentativas: validar e barato, entao um
   * erro de digitacao nao pode custar a cota de cadastro (R5).
   */
  async consumirInvalido(ip: string, agora: Date = new Date()): Promise<void> {
    await this.contar(`cadastro-invalido:${ip}`, CADASTROS_INVALIDOS_POR_IP, agora);
  }

  private async contar(chave: string, teto: number, agora: Date): Promise<void> {
    const janelaMs = env.loginJanelaMinutos * 60_000;
    const registro = await this.tentativas.ler(chave);
    const recentes = registro?.falhas ?? [];

    // `teto` cadastros passam; o seguinte cai. A janela e podada na escrita: o
    // contador nunca carrega entradas antigas.
    if (recentes.length >= teto) {
      const avaliacao = avaliarBloqueioLogin(
        recentes.map((data) => data.getTime()),
        agora.getTime(),
        teto,
        janelaMs,
      );
      throw Erros.muitasTentativas(Math.max(1, avaliacao.retryAfterSegundos));
    }
    await this.tentativas.registrarFalha([chave], agora, janelaMs);
  }
}
