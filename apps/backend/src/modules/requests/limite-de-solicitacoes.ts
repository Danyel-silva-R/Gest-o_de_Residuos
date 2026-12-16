import { Inject, Injectable } from '@nestjs/common';
import { env } from '../../common/config/env.instance';
import { Erros } from '../../common/errors/erros';
import { avaliarBloqueioLogin } from '../../common/security/login-throttle.rules';
import { ARMAZEM_DE_TENTATIVAS, type ArmazemDeTentativas } from '../auth/estado';

/** Solicitacoes aceitas por sessao dentro da janela de login (D12). */
export const SOLICITACOES_POR_SESSAO = 20;

/**
 * Tetos do `POST /citizen/requests`. O rate limit existe porque o POST
 * responde 201/404 ao `organizationId` do corpo: sem teto, o endpoint vira
 * sonda de enumeracao de organizacoes (e gerador de linhas) para um script que
 * so precise de uma sessao de cidadao. O teto e POR USUARIO (nao por IP): o
 * cidadao legitimo pode estar atras de NAT compartilhado.
 *
 * Alem do teto geral, um teto curto so para pedidos RECUSADOS (404/400):
 * quem prova organizacoes erradas de proposito bate nesse teto em poucas
 * tentativas, sem gastar a cota de pedidos que vao de fato ser gravados.
 */
export const SOLICITACOES_RECUSADAS_POR_SESSAO = 5;

/**
 * Rate limit do `POST /citizen/requests`, no padrao do `LimiteDeCadastro`
 * (ETAPA 01): mesmo `ArmazemDeTentativas`, mesma janela, mesma resposta 429.
 */
@Injectable()
export class LimiteDeSolicitacoes {
  constructor(@Inject(ARMAZEM_DE_TENTATIVAS) private readonly tentativas: ArmazemDeTentativas) {}

  /** Conta mais um pedido do usuario; estoura 429 quando passa do limite. */
  async consumir(usuarioId: string, agora: Date = new Date()): Promise<void> {
    await this.contar(`solicitacao:${usuarioId}`, SOLICITACOES_POR_SESSAO, agora);
  }

  /**
   * Conta um pedido RECUSADO por organizacao invalida (404/400). O teto e
   * curto: o caminho legitimo (organizacao ATIVA) nunca cai aqui.
   */
  async consumirRecusada(usuarioId: string, agora: Date = new Date()): Promise<void> {
    await this.contar(
      `solicitacao-recusada:${usuarioId}`,
      SOLICITACOES_RECUSADAS_POR_SESSAO,
      agora,
    );
  }

  private async contar(chave: string, teto: number, agora: Date): Promise<void> {
    const janelaMs = env.loginJanelaMinutos * 60_000;
    const registro = await this.tentativas.ler(chave);
    const recentes = registro?.falhas ?? [];

    // `teto` pedidos passam; o seguinte cai. A janela e podada na escrita.
    if (recentes.length >= teto) {
      const avaliacao = avaliarBloqueioLogin(
        recentes.map((data) => data.getTime()),
        agora.getTime(),
        teto,
        janelaMs,
      );
      throw Erros.muitasTentativasNaOperacao(Math.max(1, avaliacao.retryAfterSegundos));
    }
    await this.tentativas.registrarFalha([chave], agora, janelaMs);
  }
}
