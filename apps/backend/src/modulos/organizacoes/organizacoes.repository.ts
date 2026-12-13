import type { Origem } from '../../db/data-source';
import { Bairro } from '../../db/entidades/bairro.entidade';
import { ConfiguracaoOrganizacao } from '../../db/entidades/configuracao-organizacao.entidade';
import { MembroOrganizacao } from '../../db/entidades/membro-organizacao.entidade';
import { Organizacao } from '../../db/entidades/organizacao.entidade';

/**
 * Unica camada que fala com o TypeORM neste modulo.
 * `organizacaoId` e o primeiro parametro de toda consulta operacional; as duas
 * rotas publicas (H1) leem por id da URL e so devolvem organizacao ativa.
 */

export const organizacoesRepository = {
  async listarPublicas(origem: Origem): Promise<Organizacao[]> {
    return origem
      .obter()
      .getRepository(Organizacao)
      .createQueryBuilder('o')
      .where('o.ativa = :ativa', { ativa: true })
      .andWhere('o.servico_publico = :servico', { servico: true })
      .orderBy('o.nome', 'ASC')
      .getMany();
  },

  async buscarPorId(origem: Origem, organizacaoId: string): Promise<Organizacao | null> {
    return origem
      .obter()
      .getRepository(Organizacao)
      .findOne({ where: { id: organizacaoId } });
  },

  async buscarVinculoAtivo(
    origem: Origem,
    organizacaoId: string,
    usuarioId: string,
  ): Promise<MembroOrganizacao | null> {
    return origem
      .obter()
      .getRepository(MembroOrganizacao)
      .findOne({
        where: { organizacaoId, usuarioId, ativo: true },
      });
  },

  async buscarConfiguracao(
    origem: Origem,
    organizacaoId: string,
  ): Promise<ConfiguracaoOrganizacao | null> {
    return origem
      .obter()
      .getRepository(ConfiguracaoOrganizacao)
      .findOne({ where: { organizacaoId } });
  },

  async listarBairrosAtivos(
    origem: Origem,
    organizacaoId: string,
  ): Promise<Pick<Bairro, 'id' | 'nome' | 'slug'>[]> {
    return origem
      .obter()
      .getRepository(Bairro)
      .createQueryBuilder('b')
      .select(['b.id', 'b.nome', 'b.slug'])
      .where('b.organizacao_id = :organizacaoId', { organizacaoId })
      .andWhere('b.ativo = :ativo', { ativo: true })
      .orderBy('b.nome', 'ASC')
      .getMany();
  },

  async listarBairrosPorOrganizacao(
    origem: Origem,
    organizacaoId: string,
  ): Promise<Pick<Bairro, 'id' | 'nome' | 'slug' | 'ativo'>[]> {
    return origem
      .obter()
      .getRepository(Bairro)
      .createQueryBuilder('b')
      .select(['b.id', 'b.nome', 'b.slug', 'b.ativo'])
      .where('b.organizacao_id = :organizacaoId', { organizacaoId })
      .orderBy('b.nome', 'ASC')
      .getMany();
  },

  async buscarBairroPorId(
    origem: Origem,
    organizacaoId: string,
    bairroId: string,
  ): Promise<Bairro | null> {
    return origem
      .obter()
      .getRepository(Bairro)
      .findOne({ where: { organizacaoId, id: bairroId } });
  },

  async buscarBairroPorSlug(
    origem: Origem,
    organizacaoId: string,
    slug: string,
  ): Promise<Bairro | null> {
    return origem.obter().getRepository(Bairro).findOne({ where: { organizacaoId, slug } });
  },

  async inserirBairro(origem: Origem, bairro: Bairro): Promise<void> {
    await origem.obter().getRepository(Bairro).insert(bairro);
  },

  async atualizarBairro(
    origem: Origem,
    organizacaoId: string,
    bairroId: string,
    mudancas: Partial<Pick<Bairro, 'nome' | 'slug' | 'ativo'>>,
  ): Promise<void> {
    await origem.obter().getRepository(Bairro).update({ organizacaoId, id: bairroId }, mudancas);
  },
};
