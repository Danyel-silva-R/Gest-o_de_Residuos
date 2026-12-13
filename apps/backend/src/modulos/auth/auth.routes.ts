import type { Router } from 'express';
import type { DependenciasApp } from '../../core/sessao/contexto';
import { criarAuthController } from './auth.controller';

/** Declara verbo e caminho. Toda logica vive no controller/service. */
export function registrarAuthRotas(router: Router, deps: DependenciasApp): void {
  const controller = criarAuthController(deps);
  router.post('/auth/cadastro', (req, res, next) => {
    controller.cadastro(req, res).catch(next);
  });
  router.post('/auth/login', (req, res, next) => {
    controller.login(req, res).catch(next);
  });
  router.post('/auth/logout', (req, res, next) => {
    controller.logout(req, res).catch(next);
  });
  router.post('/auth/sessoes/encerramento', (req, res, next) => {
    controller.encerrarSessoes(req, res).catch(next);
  });
  router.post('/auth/recuperacao', (req, res, next) => {
    controller.recuperacao(req, res).catch(next);
  });
  router.post('/auth/recuperacao/:token', (req, res, next) => {
    controller.definirSenha(req, res).catch(next);
  });
}
