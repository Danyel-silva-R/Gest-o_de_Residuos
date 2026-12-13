import type { Origem } from '../../db/data-source';
import { CsrfToken } from '../../db/entidades/csrf-token.entidade';
import { MembroOrganizacao } from '../../db/entidades/membro-organizacao.entidade';
import { RecuperacaoSenha } from '../../db/entidades/recuperacao-senha.entidade';
import { Sessao } from '../../db/entidades/sessao.entidade';
import { TentativaLogin } from '../../db/entidades/tentativa-login.entidade';
import { Usuario } from '../../db/entidades/usuario.entidade';

/**
 * Unica camada do modulo auth que importa o TypeORM.
 * Sessao, CSRF, recuperacao e tentativas nao sao operacionais: nao tem tenant.
 */

export type SessaoGravada = Pick<
  Sessao,
  | 'id'
  | 'usuarioId'
  | 'tokenHash'
  | 'expiraEm'
  | 'revogadaEm'
  | 'versaoUsuario'
  | 'versaoVinculo'
  | 'organizacaoId'
  | 'membroId'
  | 'ipHash'
  | 'dispositivoHash'
>;

export const sessaoRepository = {
  async criarUsuario(
    origem: Origem,
    usuario: Pick<
      Usuario,
      'id' | 'nome' | 'email' | 'senhaHash' | 'telefone' | 'cpf' | 'situacao' | 'ultimoAcessoEm'
    >,
  ): Promise<void> {
    await origem.obter().getRepository(Usuario).insert(usuario);
  },

  async buscarUsuarioPorEmail(origem: Origem, email: string): Promise<Usuario | null> {
    return origem.obter().getRepository(Usuario).findOne({ where: { email } });
  },

  async buscarUsuarioPorId(origem: Origem, id: string): Promise<Usuario | null> {
    return origem.obter().getRepository(Usuario).findOne({ where: { id } });
  },

  async registrarAcesso(origem: Origem, usuarioId: string, quando: Date): Promise<void> {
    await origem
      .obter()
      .getRepository(Usuario)
      .update({ id: usuarioId }, { ultimoAcessoEm: quando });
  },

  async atualizarSenha(origem: Origem, usuarioId: string, senhaHash: string): Promise<void> {
    await origem
      .obter()
      .getRepository(Usuario)
      .createQueryBuilder()
      .update()
      .set({ senhaHash, versaoSessao: () => 'versao_sessao + 1' })
      .where('id = :usuarioId', { usuarioId })
      .execute();
  },

  /** Vinculo ativo mais antigo do usuario (etapa 01: uma organizacao por conta). */
  async buscarVinculoAtivo(origem: Origem, usuarioId: string): Promise<MembroOrganizacao | null> {
    return origem
      .obter()
      .getRepository(MembroOrganizacao)
      .findOne({ where: { usuarioId, ativo: true }, order: { criadaEm: 'ASC' } });
  },

  async registrarTentativa(origem: Origem, tentativa: TentativaLogin): Promise<void> {
    await origem.obter().getRepository(TentativaLogin).insert(tentativa);
  },

  /** Somente fatos da janela: a decisao de bloquear e regra pura. */
  async listarTentativas(
    origem: Origem,
    identificador: string,
    ipHash: string,
    desde: Date,
  ): Promise<{ quando: Date }[]> {
    const registros = await origem
      .obter()
      .getRepository(TentativaLogin)
      .createQueryBuilder('t')
      .select(['t.criada_em AS quando'])
      .where('t.identificador = :identificador', { identificador })
      .andWhere('t.ip_hash = :ipHash', { ipHash })
      .andWhere('t.criada_em > :desde', { desde })
      .getRawMany<{ quando: Date }>();
    return registros.map((r) => ({ quando: new Date(r.quando) }));
  },

  async limparTentativas(origem: Origem, identificador: string, ipHash: string): Promise<void> {
    await origem
      .obter()
      .getRepository(TentativaLogin)
      .createQueryBuilder()
      .delete()
      .where('identificador = :identificador', { identificador })
      .andWhere('ip_hash = :ipHash', { ipHash })
      .execute();
  },

  /** Descarta falhas antigas (manutencao barata, chamada no login). */
  async limparTentativasAnteriores(origem: Origem, antes: Date): Promise<void> {
    await origem
      .obter()
      .getRepository(TentativaLogin)
      .createQueryBuilder()
      .delete()
      .where('criada_em <= :antes', { antes })
      .execute();
  },

  async criarSessao(
    origem: Origem,
    sessao: SessaoGravada & { organizacaoId: string | null; membroId: string | null },
  ): Promise<void> {
    await origem.obter().getRepository(Sessao).insert(sessao);
  },

  async buscarSessaoPorHash(origem: Origem, tokenHash: string): Promise<Sessao | null> {
    return origem.obter().getRepository(Sessao).findOne({ where: { tokenHash } });
  },

  async revogarSessao(origem: Origem, sessaoId: string, quando: Date): Promise<void> {
    await origem
      .obter()
      .getRepository(Sessao)
      .createQueryBuilder()
      .update()
      .set({ revogadaEm: quando })
      .where('id = :sessaoId', { sessaoId })
      .andWhere('revogada_em IS NULL')
      .execute();
  },

  async revogarTodasDoUsuario(origem: Origem, usuarioId: string, quando: Date): Promise<void> {
    await origem
      .obter()
      .getRepository(Sessao)
      .createQueryBuilder()
      .update()
      .set({ revogadaEm: quando })
      .where('usuario_id = :usuarioId', { usuarioId })
      .andWhere('revogada_em IS NULL')
      .execute();
  },

  async criarCsrf(
    origem: Origem,
    csrf: Pick<CsrfToken, 'id' | 'tokenHash' | 'sessaoId' | 'expiraEm'>,
  ): Promise<void> {
    await origem.obter().getRepository(CsrfToken).insert(csrf);
  },

  async criarRecuperacao(
    origem: Origem,
    registro: Pick<RecuperacaoSenha, 'id' | 'usuarioId' | 'tokenHash' | 'expiraEm'>,
  ): Promise<void> {
    await origem.obter().getRepository(RecuperacaoSenha).insert(registro);
  },

  async buscarRecuperacaoPorHash(
    origem: Origem,
    tokenHash: string,
  ): Promise<RecuperacaoSenha | null> {
    return origem.obter().getRepository(RecuperacaoSenha).findOne({ where: { tokenHash } });
  },

  /** Uso unico atomico: grava `usada_em` so se ainda era nulo. */
  async consumirRecuperacao(origem: Origem, id: string, quando: Date): Promise<boolean> {
    const resultado = await origem
      .obter()
      .getRepository(RecuperacaoSenha)
      .createQueryBuilder()
      .update()
      .set({ usadaEm: quando })
      .where('id = :id', { id })
      .andWhere('usada_em IS NULL')
      .execute();
    return (resultado.affected ?? 0) > 0;
  },

  /** Pedido novo invalida os anteriores ainda abertos. */
  async invalidarRecuperacoesAbertas(
    origem: Origem,
    usuarioId: string,
    quando: Date,
  ): Promise<void> {
    await origem
      .obter()
      .getRepository(RecuperacaoSenha)
      .createQueryBuilder()
      .update()
      .set({ usadaEm: quando })
      .where('usuario_id = :usuarioId', { usuarioId })
      .andWhere('usada_em IS NULL')
      .execute();
  },

  async limparSessoesExpiradas(origem: Origem, antes: Date): Promise<void> {
    await origem
      .obter()
      .getRepository(Sessao)
      .createQueryBuilder()
      .delete()
      .where('expira_em <= :antes', { antes })
      .execute();
  },
};
