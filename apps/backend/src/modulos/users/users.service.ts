import type { Origem } from '../../db/data-source';
import { ErroAplicacao } from '../../core/erros/erro-aplicacao';
import { organizacaoDaUrlConfere } from '../../core/tenant/tenant.regras';
import { normalizarNome, permissoesDoUsuario, resumoVinculos } from './users.regras';
import { usersRepository } from './users.repository';
import type { EntradaPerfil, RespostaMe, RespostaPerfil } from './users.schemas';

export interface ContextoUsers {
  origem: Origem;
  agora: () => Date;
  usuarioId: string;
}

export const usersService = {
  /**
   * GET /me: identidade, vinculos ativos e permissoes efetivas.
   * Com `?organizacaoId=` (H6), a organizacao precisa constar entre os vinculos
   * ativos do usuario; senao 404, nunca dados de outra organizacao.
   */
  async me(ctx: ContextoUsers, organizacaoId?: string | null): Promise<RespostaMe> {
    const usuario = await usersRepository.buscarPorId(ctx.origem, ctx.usuarioId);
    if (!usuario) {
      throw ErroAplicacao.naoAutenticado();
    }
    const vinculos = await usersRepository.listarVinculos(ctx.origem, usuario.id);
    if (organizacaoId) {
      const vinculoAtivo = vinculos.some(
        ({ vinculo, organizacao: _organizacao }) =>
          vinculo.ativo && organizacaoDaUrlConfere(organizacaoId, vinculo.organizacaoId),
      );
      if (!vinculoAtivo) {
        throw ErroAplicacao.naoEncontrado();
      }
    }
    const resumo = resumoVinculos(
      vinculos.map(({ vinculo, organizacao }) => ({
        organizacaoId: vinculo.organizacaoId,
        organizacaoNome: organizacao.nome,
        papel: vinculo.papel,
        ativo: vinculo.ativo,
      })),
    );
    return {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      telefone: usuario.telefone,
      vinculos: resumo,
      permissoes: permissoesDoUsuario(resumo),
    };
  },

  async perfil(ctx: ContextoUsers): Promise<RespostaPerfil> {
    const usuario = await usersRepository.buscarPorId(ctx.origem, ctx.usuarioId);
    if (!usuario) {
      throw ErroAplicacao.naoAutenticado();
    }
    return {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      telefone: usuario.telefone,
    };
  },

  /** PATCH /me/perfil: so o proprio titular; e-mail e papel nao mudam aqui. */
  async atualizarPerfil(ctx: ContextoUsers, entrada: EntradaPerfil): Promise<RespostaPerfil> {
    const mudancas: { nome?: string; telefone?: string | null } = {};
    if (entrada.nome !== undefined) {
      mudancas.nome = normalizarNome(entrada.nome);
    }
    if (entrada.telefone !== undefined) {
      mudancas.telefone = entrada.telefone;
    }
    await usersRepository.atualizarPerfil(ctx.origem, ctx.usuarioId, mudancas);
    return this.perfil(ctx);
  },
};
