import type { Router } from 'express';
import type { DependenciasApp } from '../sessao/contexto';
import { COOKIE_CSRF, gravarCookie } from '../sessao/cookies';
import { registrarCsrfDaSessao } from './csrf';

/**
 * Re-emissao do token CSRF para o front. GET nao exige token (nao muda dados);
 * o valor vai no corpo e no cookie `csrf` (HttpOnly). Chamado pela interface
 * quando uma requisicao falha com 403 por token consumido.
 */
export function registrarCsrfRotas(router: Router, deps: DependenciasApp): void {
  router.get('/csrf', async (_req, res, next) => {
    try {
      const emitido = await registrarCsrfDaSessao(deps, null);
      gravarCookie(res, deps.ambiente, COOKIE_CSRF, emitido.token, emitido.maxAgeMs);
      res.status(200).json({ csrfToken: emitido.token });
    } catch (erro) {
      next(erro);
    }
  });
}
