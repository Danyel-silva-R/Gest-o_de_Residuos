import type { RequestHandler } from 'express';
import type { DependenciasApp } from '../sessao/contexto';
import { ErroAplicacao } from '../erros/erro-aplicacao';
import { CABECALHO_CSRF, COOKIE_CSRF, lerCookie } from '../sessao/cookies';
import { gerarId, gerarToken, hashToken } from '../sessao/aleatorio';
import { csrfRepository } from './csrf.repository';
import { csrfValido, exigeCsrf } from './seguranca.regras';

/**
 * Token CSRF de uso unico: cookie `csrf` (HttpOnly) + cabecalho `X-CSRF-Token`.
 * Um token serve a uma requisicao que muda dados; a seguinte recebe outro
 * cookie. Sem token valido: 403 e nada e gravado (a guarda roda antes da rota).
 */

export const VALIDADE_CSRF_MS = 24 * 60 * 60 * 1000;

export interface TokenCsrfEmitido {
  token: string;
  maxAgeMs: number;
}

/** Cria o par (registro no banco + valor para o cookie) da sessao informada. */
export async function registrarCsrfDaSessao(
  deps: DependenciasApp,
  sessaoId: string | null,
): Promise<TokenCsrfEmitido> {
  const token = gerarToken();
  await csrfRepository.criar(deps.origem, {
    id: gerarId(),
    tokenHash: hashToken(deps.ambiente.csrfSegredo, token),
    sessaoId,
    expiraEm: new Date(deps.agora().getTime() + VALIDADE_CSRF_MS),
  });
  return { token, maxAgeMs: VALIDADE_CSRF_MS };
}

function erroCsrf(): ErroAplicacao {
  return new ErroAplicacao({
    code: 'CsrfInvalido',
    httpStatus: 403,
    message: 'Token CSRF ausente ou invalido.',
  });
}

/** Confere cookie x cabecalho, descobre o registro e o consome (uso unico). */
export async function consumirCsrf(
  cookies: Record<string, unknown>,
  cabecalho: string | undefined,
  deps: DependenciasApp,
): Promise<void> {
  const doCookie = lerCookie(cookies, COOKIE_CSRF);
  if (!csrfValido(cabecalho, doCookie)) {
    throw erroCsrf();
  }
  const registro = await csrfRepository.buscarPorHash(
    deps.origem,
    hashToken(deps.ambiente.csrfSegredo, cabecalho as string),
  );
  if (!registro || registro.usadaEm || registro.expiraEm.getTime() <= deps.agora().getTime()) {
    throw erroCsrf();
  }
  // Consome antes de executar a rota: repetir a mesma requisicao falha.
  await csrfRepository.marcarUsado(deps.origem, registro.id, deps.agora());
}

/** Guarda global montada em app.ts antes das rotas. */
export function guardaCsrf(deps: DependenciasApp): RequestHandler {
  return (req, _res, next) => {
    const caminho = req.path.replace(/^\/api\/v1/, '');
    if (!exigeCsrf({ metodo: req.method, caminho })) {
      next();
      return;
    }
    consumirCsrf(req.cookies ?? {}, req.header(CABECALHO_CSRF), deps)
      .then(() => next())
      .catch(next);
  };
}

export { CABECALHO_CSRF };
