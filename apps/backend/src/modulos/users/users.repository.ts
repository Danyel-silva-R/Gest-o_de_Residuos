import type { Origem } from '../../db/data-source';
import { MembroOrganizacao } from '../../db/entidades/membro-organizacao.entidade';
import { Organizacao } from '../../db/entidades/organizacao.entidade';
import { Usuario } from '../../db/entidades/usuario.entidade';

/**
 * Unica camada do modulo users que importa o TypeORM. `usuarioId` identifica o
 * titular da sessao; o vinculo operacional vem sempre com `organizacaoId`.
 * `senhaHash` e lido so no login (auth.repository) e nunca sai de resposta.
 */
export const usersRepository = {
  async buscarPorId(origem: Origem, usuarioId: string): Promise<Usuario | null> {
    return origem
      .obter()
      .getRepository(Usuario)
      .findOne({ where: { id: usuarioId } });
  },

  async atualizarPerfil(
    origem: Origem,
    usuarioId: string,
    mudancas: Partial<Pick<Usuario, 'nome' | 'telefone'>>,
  ): Promise<void> {
    await origem.obter().getRepository(Usuario).update({ id: usuarioId }, mudancas);
  },

  /** So organizacao ativa aparece em /me (inativa corta tudo). */
  async listarVinculos(
    origem: Origem,
    usuarioId: string,
  ): Promise<{ vinculo: MembroOrganizacao; organizacao: Organizacao }[]> {
    const vinculos = await origem
      .obter()
      .getRepository(MembroOrganizacao)
      .createQueryBuilder('m')
      .select(['m.id', 'm.organizacaoId', 'm.papel', 'm.ativo'])
      .where('m.usuario_id = :usuarioId', { usuarioId })
      .getMany();
    const saida: { vinculo: MembroOrganizacao; organizacao: Organizacao }[] = [];
    for (const vinculo of vinculos) {
      const organizacao = await origem
        .obter()
        .getRepository(Organizacao)
        .findOne({ where: { id: vinculo.organizacaoId } });
      if (organizacao && organizacao.ativa) {
        saida.push({ vinculo, organizacao });
      }
    }
    return saida;
  },
};
