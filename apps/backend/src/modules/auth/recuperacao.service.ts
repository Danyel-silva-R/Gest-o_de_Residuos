import { Inject, Injectable } from '@nestjs/common';
import { env } from '../../common/config/env.instance';
import { Erros } from '../../common/errors/erros';
import { ContasService, HashDeSenha } from './contas.service';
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
 */
@Injectable()
export class RecuperacaoService {
  constructor(
    private readonly contas: ContasService,
    @Inject(ARMAZEM_DE_RECUPERACAO) private readonly armazem: ArmazemDeRecuperacao,
    @Inject(ARMAZEM_DE_SESSAO) private readonly sessaoArmazem: ArmazemDeSessao,
    private readonly hash: HashDeSenha,
  ) {}

  /**
   * Cria o token de recuperacao. Resposta identica exista ou nao o e-mail —
   * a API nunca revela se a conta existe.
   */
  async solicitar(email: string): Promise<{ token?: string; expiraEm: Date }> {
    const credenciais = await this.contas.buscarCredenciais(email);
    if (!credenciais) {
      return { expiraEm: new Date(Date.now() + env.recuperacaoExpiraMinutos * 60_000) };
    }
    const registro = await this.armazem.criar(
      credenciais.id,
      env.recuperacaoExpiraMinutos * 60_000,
    );
    return { token: registro.token, expiraEm: registro.expiraEm };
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
