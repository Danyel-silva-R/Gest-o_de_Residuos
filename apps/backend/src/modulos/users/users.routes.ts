import type { Router } from 'express';
import type { DependenciasApp } from '../../core/sessao/contexto';
import { criarUsersController } from './users.controller';

/** H2: conta do titular autenticado. GET /me devolve identidade e permissoes. */
export function registrarUsersRotas(router: Router, deps: DependenciasApp): void {
  const controller = criarUsersController(deps);
  router.get('/me', (req, res, next) => {
    controller.me(req, res).catch(next);
  });
  router.get('/me/perfil', (req, res, next) => {
    controller.perfil(req, res).catch(next);
  });
  router.patch('/me/perfil', (req, res, next) => {
    controller.atualizarPerfil(req, res).catch(next);
  });
}
