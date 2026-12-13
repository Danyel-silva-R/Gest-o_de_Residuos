import type { Origem } from '../../db/data-source';
import { CsrfToken } from '../../db/entidades/csrf-token.entidade';

/** Persistencia do token CSRF. A guarda (csrf.ts) so conhece este repository. */
export const csrfRepository = {
  async criar(
    origem: Origem,
    registro: Pick<CsrfToken, 'id' | 'tokenHash' | 'sessaoId' | 'expiraEm'>,
  ): Promise<void> {
    await origem.obter().getRepository(CsrfToken).insert(registro);
  },

  async buscarPorHash(origem: Origem, tokenHash: string): Promise<CsrfToken | null> {
    return origem.obter().getRepository(CsrfToken).findOne({ where: { tokenHash } });
  },

  async marcarUsado(origem: Origem, id: string, quando: Date): Promise<void> {
    await origem.obter().getRepository(CsrfToken).update({ id }, { usadaEm: quando });
  },

  async limparDaSessao(origem: Origem, sessaoId: string): Promise<void> {
    await origem
      .obter()
      .getRepository(CsrfToken)
      .createQueryBuilder()
      .delete()
      .where('sessao_id = :sessaoId', { sessaoId })
      .execute();
  },
};
