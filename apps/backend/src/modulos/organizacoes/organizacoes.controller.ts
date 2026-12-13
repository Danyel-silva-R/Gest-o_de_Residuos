import type { Request, Response } from 'express';
import { z } from 'zod';
import type { DependenciasApp } from '../../core/sessao/contexto';
import { sessaoDoCookie } from '../../core/sessao/contexto';
import { organizacoesService } from './organizacoes.service';
import {
  esquemaBairroAtualizacao,
  esquemaBairroCriacao,
  esquemaListaBairros,
  esquemaListaPublica,
} from './organizacoes.schemas';

const esquemaPaginacao = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

function paramId(req: Request, nome: string): string {
  const valor = (req.params as Record<string, unknown>)[nome];
  return typeof valor === 'string' ? valor : '';
}

export function criarOrganizacoesController(deps: DependenciasApp) {
  return {
    /** H1: organizacoes ativas com servico publico. Sem sessao. */
    async publicas(req: Request, res: Response): Promise<void> {
      const { page, pageSize } = esquemaPaginacao.parse(req.query);
      const lista = await organizacoesService.listarPublicas(
        { origem: deps.origem, agora: deps.agora },
        { page, pageSize },
      );
      res.status(200).json(esquemaListaPublica.parse(lista));
    },

    /** H1/H7.1: bairros de organizacao ativa, sem sessao. */
    async bairrosPublicos(req: Request, res: Response): Promise<void> {
      const bairros = await organizacoesService.bairrosPublicos(
        { origem: deps.origem, agora: deps.agora },
        paramId(req, 'organizacaoId'),
      );
      res.status(200).json(esquemaListaBairros.parse({ dados: bairros }));
    },

    /** H4: lista para o painel; exigir administrador antes de mostrar inativos. */
    async bairrosAdministrativos(req: Request, res: Response): Promise<void> {
      const atual = await sessaoDoCookie(deps, req.cookies ?? {});
      const bairros = await organizacoesService.listarBairrosAdministrativos(
        { origem: deps.origem, agora: deps.agora, usuarioId: atual?.usuario.id },
        paramId(req, 'organizacaoId'),
      );
      res.status(200).json(esquemaListaBairros.parse({ dados: bairros }));
    },

    async criarBairro(req: Request, res: Response): Promise<void> {
      const atual = await sessaoDoCookie(deps, req.cookies ?? {});
      const entrada = esquemaBairroCriacao.parse(req.body);
      const bairro = await organizacoesService.criarBairro(
        { origem: deps.origem, agora: deps.agora, usuarioId: atual?.usuario.id },
        paramId(req, 'organizacaoId'),
        entrada,
      );
      res.status(201).json(bairro);
    },

    async atualizarBairro(req: Request, res: Response): Promise<void> {
      const atual = await sessaoDoCookie(deps, req.cookies ?? {});
      const entrada = esquemaBairroAtualizacao.parse(req.body);
      const bairro = await organizacoesService.atualizarBairro(
        { origem: deps.origem, agora: deps.agora, usuarioId: atual?.usuario.id },
        paramId(req, 'organizacaoId'),
        paramId(req, 'bairroId'),
        entrada,
      );
      res.status(200).json(bairro);
    },
  };
}
