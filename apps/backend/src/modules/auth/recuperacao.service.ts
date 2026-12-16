import { Inject, Injectable } from '@nestjs/common';
import { env } from '../../common/config/env.instance';
import { Erros } from '../../common/errors/erros';
import { ContasService, HashDeSenha } from './contas.service';
import { ENTREGA_DE_RECUPERACAO, type EntregaDeRecuperacao } from './entrega-de-recuperacao';
import {
  ARMAZEM_DE_RECUPERACAO,
  ARMAZEM_DE_SESSAO,
  type ArmazemDeRecuperacao,
  type ArmazemDeSessao,
} from './estado';

/**
 * Recuperacao de senha sem tabela de token (P-03): o schema do banco nao tem
 * tabela propria, entao o token vive num armazem com TTL (adapter trocavel,
 * hoje em memoria) e vale UMA vez.
 *
 * O token sai do servidor apenas pela `EntregaDeRecuperacao` (arquivo em dev,
 * provedor de e-mail em producao) — nunca pela resposta HTTP (C1).
 */
@Injectable()
export class RecuperacaoService {
  constructor(
    private readonly contas: ContasService,
    @Inject(ARMAZEM_DE_RECUPERACAO) private readonly armazem: ArmazemDeRecuperacao,
    @Inject(ARMAZEM_DE_SESSAO) private readonly sessaoArmazem: ArmazemDeSessao,
    @Inject(ENTREGA_DE_RECUPERACAO) private readonly entrega: EntregaDeRecuperacao,
    private readonly hash: HashDeSenha,
  ) {}

  /**
   * Cria e entrega o token de recuperacao. Resposta identica exista ou nao o
   * e-mail — a API nunca revela se a conta existe.
   */
  async solicitar(email: string): Promise<{ expiraEm: Date }> {
    const credenciais = await this.contas.buscarCredenciais(email);
    if (!credenciais) {
      return { expiraEm: new Date(Date.now() + env.recuperacaoExpiraMinutos * 60_000) };
    }
    // Um pedido invalida o anterior: so o ultimo token entregue vale.
    await this.armazem.invalidarDoUsuario(credenciais.id);
    const registro = await this.armazem.criar(
      credenciais.id,
      env.recuperacaoExpiraMinutos * 60_000,
    );
    await this.entrega.entregar(email, registro.token, registro.expiraEm);
    return { expiraEm: registro.expiraEm };
  }

  /** Confirma a troca; token reutilizado/expirado/desconhecido -> 400. */
  async confirmar(token: string, senhaNova: string): Promise<void> {
    const registro = await this.armazem.consumir(token);
    if (!registro) {
      throw Erros.tokenInvalido();
    }
    await this.contas.definirSenha(registro.usuarioId, await this.hash.gerar(senhaNova));
    await this.sessaoArmazem.revogarDoUsuario(registro.usuarioId);
  }
}
