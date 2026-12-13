import type { Ambiente } from '../../config/env';
import type { Origem } from '../../db/data-source';
import type { Sessao } from '../../db/entidades/sessao.entidade';
import type { Usuario } from '../../db/entidades/usuario.entidade';
import { ErroAplicacao } from '../erros/erro-aplicacao';
import { COOKIE_SESSAO, lerCookie } from './cookies';
import { hashToken } from './aleatorio';
import { sessaoRepository } from '../../modulos/auth/auth.repository';

/**
 * Fachada injetada no app: controllers recebem ambiente, banco e relogio por
 * aqui, nunca importam o DataSource. Os testes trocam `origem` e `agora`.
 */
export interface DependenciasApp {
  ambiente: Ambiente;
  origem: Origem;
  agora: () => Date;
}

export interface SessaoAutenticada {
  sessao: Sessao;
  usuario: Usuario;
}

/** Sessao valida do cookie (nao revogada, vigente, usuario ativo) ou null. */
export async function sessaoDoCookie(
  deps: DependenciasApp,
  cookies: Record<string, unknown>,
): Promise<SessaoAutenticada | null> {
  const token = lerCookie(cookies, COOKIE_SESSAO);
  if (!token) {
    return null;
  }
  const sessao = await sessaoRepository.buscarSessaoPorHash(
    deps.origem,
    hashToken(deps.ambiente.sessaoSegredo, token),
  );
  if (!sessao || sessao.revogadaEm || sessao.expiraEm.getTime() <= deps.agora().getTime()) {
    return null;
  }
  const usuario = await sessaoRepository.buscarUsuarioPorId(deps.origem, sessao.usuarioId);
  if (!usuario || usuario.situacao !== 'ativo' || sessao.versaoUsuario !== usuario.versaoSessao) {
    return null;
  }
  return { sessao, usuario };
}

/** Sem sessao valida responde 401 (rotas que exigem login). */
export async function exigirSessao(
  deps: DependenciasApp,
  cookies: Record<string, unknown>,
): Promise<SessaoAutenticada> {
  const atual = await sessaoDoCookie(deps, cookies);
  if (!atual) {
    throw ErroAplicacao.naoAutenticado();
  }
  return atual;
}
