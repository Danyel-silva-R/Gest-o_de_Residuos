import type { Origem } from '../../db/data-source';
import { Bairro } from '../../db/entidades/bairro.entidade';
import { ErroAplicacao } from '../../core/erros/erro-aplicacao';
import { gerarId, slugificar } from '../../core/sessao/aleatorio';
import {
  organizacaoDaUrlConfere,
  organizacaoPodeSerConsultadaPublicamente,
} from '../../core/tenant/tenant.regras';
import { organizacoesRepository } from './organizacoes.repository';
import { podeGerenciarBairros } from './organizacoes.regras';
import type {
  BairroPublico,
  ConfiguracaoPublica,
  EntradaBairroAtualizacao,
  EntradaBairroCriacao,
  OrganizacaoPublica,
} from './organizacoes.schemas';

/**
 * Regra de aplicacao do modulo organizacoes. A organizacao vem do id da URL,
 * nunca do corpo; o service decide se ela pode ser vista sem sessao e confere
 * o vinculo antes de qualquer escrita.
 */

export interface ContextoOrganizacoes {
  origem: Origem;
  agora: () => Date;
  usuarioId?: string;
}

export interface ListaPaginada<T> {
  dados: T[];
  meta: { page: number; pageSize: number; total: number };
}

export const organizacoesService = {
  /** H1: so organizacao ativa com servico publico. */
  async listarPublicas(
    ctx: ContextoOrganizacoes,
    filtros: { page: number; pageSize: number },
  ): Promise<ListaPaginada<OrganizacaoPublica>> {
    const todas = await organizacoesRepository.listarPublicas(ctx.origem);
    const inicio = (filtros.page - 1) * filtros.pageSize;
    const pagina = todas.slice(inicio, inicio + filtros.pageSize);
    return {
      dados: pagina.map((o) => ({
        id: o.id,
        nome: o.nome,
        slug: o.slug,
        descricao: o.descricao,
        municipios: o.municipios ?? [],
      })),
      meta: { page: filtros.page, pageSize: filtros.pageSize, total: todas.length },
    };
  },

  /**
   * H1/H4.1: leitura de bairros sem sessao, mas so de organizacao ativa.
   * Inexistente ou inativa responde 404, sem revelar nada do recurso.
   */
  async bairrosPublicos(
    ctx: ContextoOrganizacoes,
    organizacaoId: string,
  ): Promise<BairroPublico[]> {
    if (!/^[0-9a-f-]{36}$/i.test(organizacaoId)) {
      throw ErroAplicacao.naoEncontrado();
    }
    const organizacao = await organizacoesRepository.buscarPorId(ctx.origem, organizacaoId);
    if (!organizacaoPodeSerConsultadaPublicamente(organizacao) || !organizacao) {
      throw ErroAplicacao.naoEncontrado();
    }
    const bairros = await organizacoesRepository.listarBairrosAtivos(ctx.origem, organizacao.id);
    return bairros.map((b) => ({ id: b.id, nome: b.nome, slug: b.slug }));
  },

  /** H4: lista completa (inclusive inativos) para o administrador do vinculo. */
  async listarBairrosAdministrativos(
    ctx: ContextoOrganizacoes,
    organizacaoId: string,
  ): Promise<BairroPublico[]> {
    const { organizacaoId: idOrganizacao } = await this.exigirAdministradorDaUrl(
      ctx,
      organizacaoId,
    );
    const bairros = await organizacoesRepository.listarBairrosPorOrganizacao(
      ctx.origem,
      idOrganizacao,
    );
    return bairros.map((b) => ({ id: b.id, nome: b.nome, slug: b.slug }));
  },

  /** Configuracao publica da organizacao (somente organizacao ativa). */
  async configuracaoPublica(
    ctx: ContextoOrganizacoes,
    organizacaoId: string,
  ): Promise<ConfiguracaoPublica> {
    const organizacao = await organizacoesRepository.buscarPorId(ctx.origem, organizacaoId);
    if (!organizacao || !organizacao.ativa) {
      throw ErroAplicacao.naoEncontrado();
    }
    const config = await organizacoesRepository.buscarConfiguracao(ctx.origem, organizacao.id);
    return {
      prazoDias: Number(config?.prazoDias ?? 2),
      prorrogacaoDias: Number(config?.prorrogacaoDias ?? 1),
      horarioAtendimento: config?.horarioAtendimento ?? null,
    };
  },

  /**
   * H4: escrita de bairros por administrador. Organizacao de outro vinculo na
   * URL responde 404 (nunca 403). Sem sessao: 401.
   */
  async exigirAdministradorDaUrl(
    ctx: ContextoOrganizacoes,
    organizacaoId: string,
  ): Promise<{ organizacaoId: string }> {
    if (!ctx.usuarioId) {
      throw ErroAplicacao.naoAutenticado();
    }
    if (!/^[0-9a-f-]{36}$/i.test(organizacaoId)) {
      throw ErroAplicacao.naoEncontrado();
    }
    const organizacao = await organizacoesRepository.buscarPorId(ctx.origem, organizacaoId);
    if (!organizacao) {
      throw ErroAplicacao.naoEncontrado();
    }
    const vinculo = await organizacoesRepository.buscarVinculoAtivo(
      ctx.origem,
      organizacao.id,
      ctx.usuarioId,
    );
    // Vinculo inexistente com esta organizacao: 404, sem distinguir de ausente.
    if (!vinculo || !organizacaoDaUrlConfere(organizacao.id, vinculo.organizacaoId)) {
      throw ErroAplicacao.naoEncontrado();
    }
    if (
      !podeGerenciarBairros(
        {
          organizacaoId: vinculo.organizacaoId,
          papel: vinculo.papel,
          ativo: vinculo.ativo,
          organizacao,
        },
        organizacaoId,
      )
    ) {
      throw ErroAplicacao.semPermissao('Apenas o administrador da organizacao edita bairros.');
    }
    return { organizacaoId: organizacao.id };
  },

  async criarBairro(
    ctx: ContextoOrganizacoes,
    organizacaoId: string,
    entrada: EntradaBairroCriacao,
  ): Promise<{ id: string; nome: string; slug: string; ativo: boolean }> {
    const { organizacaoId: idOrganizacao } = await this.exigirAdministradorDaUrl(
      ctx,
      organizacaoId,
    );
    const slug = slugificar(entrada.nome);
    const repetido = await organizacoesRepository.buscarBairroPorSlug(
      ctx.origem,
      idOrganizacao,
      slug,
    );
    if (repetido) {
      throw ErroAplicacao.conflito('BairroJaExiste', 'Ja existe um bairro com este nome.');
    }
    const bairro: Bairro = {
      organizacaoId: idOrganizacao,
      id: gerarId(),
      nome: entrada.nome.trim(),
      slug,
      ativo: true,
      criadaEm: ctx.agora(),
    } as Bairro;
    await organizacoesRepository.inserirBairro(ctx.origem, bairro);
    return { id: bairro.id, nome: bairro.nome, slug: bairro.slug, ativo: bairro.ativo };
  },

  async atualizarBairro(
    ctx: ContextoOrganizacoes,
    organizacaoId: string,
    bairroId: string,
    entrada: EntradaBairroAtualizacao,
  ): Promise<{ id: string; nome: string; slug: string; ativo: boolean }> {
    const { organizacaoId: idOrganizacao } = await this.exigirAdministradorDaUrl(
      ctx,
      organizacaoId,
    );
    const bairro = await organizacoesRepository.buscarBairroPorId(
      ctx.origem,
      idOrganizacao,
      bairroId,
    );
    if (!bairro) {
      throw ErroAplicacao.naoEncontrado();
    }
    const mudancas: Partial<Pick<Bairro, 'nome' | 'slug' | 'ativo'>> = {};
    if (entrada.nome !== undefined) {
      mudancas.nome = entrada.nome.trim();
      mudancas.slug = slugificar(entrada.nome);
      const conflito = await organizacoesRepository.buscarBairroPorSlug(
        ctx.origem,
        idOrganizacao,
        mudancas.slug,
      );
      if (conflito && conflito.id !== bairro.id) {
        throw ErroAplicacao.conflito('BairroJaExiste', 'Ja existe um bairro com este nome.');
      }
    }
    if (entrada.ativo !== undefined) {
      mudancas.ativo = entrada.ativo;
    }
    await organizacoesRepository.atualizarBairro(ctx.origem, idOrganizacao, bairro.id, mudancas);
    return {
      id: bairro.id,
      nome: mudancas.nome ?? bairro.nome,
      slug: mudancas.slug ?? bairro.slug,
      ativo: mudancas.ativo ?? bairro.ativo,
    };
  },
};
