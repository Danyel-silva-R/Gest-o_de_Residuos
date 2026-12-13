import type { Router } from 'express';
import type { DependenciasApp } from '../../core/sessao/contexto';
import { criarOrganizacoesController } from '../organizacoes/organizacoes.controller';

/**
 * Localidades: bairros de uma organizacao. O contrato (API_HTTP H1/H4) coloca
 * as rotas sob `/organizacoes/{id}/bairros`; por isso o modulo reusa o
 * controller de organizacoes, que e quem conhece a regra do resource.
 */
export function registrarLocalidadesRotas(router: Router, deps: DependenciasApp): void {
  const controller = criarOrganizacoesController(deps);
  void controller;
  // Nenhuma rota propria na etapa 01: ver registrarOrganizacoesRotas.
}
