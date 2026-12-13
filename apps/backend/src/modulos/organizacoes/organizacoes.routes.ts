import type { Router } from 'express';
import type { DependenciasApp } from '../../core/sessao/contexto';
import { criarOrganizacoesController } from './organizacoes.controller';

/** H1 (sem sessao, so organizacao ativa) e H4 (escrita por administrador). */
export function registrarOrganizacoesRotas(router: Router, deps: DependenciasApp): void {
  const controller = criarOrganizacoesController(deps);
  router.get('/organizacoes/publicas', (req, res, next) => {
    controller.publicas(req, res).catch(next);
  });
  router.get('/organizacoes/:organizacaoId/bairros', (req, res, next) => {
    controller.bairrosPublicos(req, res).catch(next);
  });
  router.get('/organizacoes/:organizacaoId/bairros/administrativos', (req, res, next) => {
    controller.bairrosAdministrativos(req, res).catch(next);
  });
  router.post('/organizacoes/:organizacaoId/bairros', (req, res, next) => {
    controller.criarBairro(req, res).catch(next);
  });
  router.patch('/organizacoes/:organizacaoId/bairros/:bairroId', (req, res, next) => {
    controller.atualizarBairro(req, res).catch(next);
  });
}
