import type { Request, Response } from 'express';
import { z } from 'zod';
import type { DependenciasApp } from '../../core/sessao/contexto';
import { esquemaListaMunicipios } from './localidades.schemas';
import { localidadesService } from './localidades.service';

const esquemaPaginacao = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

/**
 * Controller de localidades. Hoje exposto apenas internamente (o contrato so
 * publica bairros sob /organizacoes/{id}/bairros); a etapa da consulta publica
 * decide se /municipios vira rota H1.
 */
export function criarLocalidadesController(deps: DependenciasApp) {
  return {
    async municipios(req: Request, res: Response): Promise<void> {
      const { page, pageSize } = esquemaPaginacao.parse(req.query);
      const lista = await localidadesService.listarMunicipios(
        { origem: deps.origem },
        { page, pageSize },
      );
      res.status(200).json(esquemaListaMunicipios.parse(lista));
    },
  };
}
