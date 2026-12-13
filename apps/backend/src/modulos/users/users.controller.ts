import type { Request, Response } from 'express';
import type { DependenciasApp } from '../../core/sessao/contexto';
import { exigirSessao } from '../../core/sessao/contexto';
import {
  esquemaMe,
  esquemaMeQuery,
  esquemaPerfil,
  esquemaPerfilAtualizacao,
} from './users.schemas';
import { usersService } from './users.service';

export function criarUsersController(deps: DependenciasApp) {
  async function contexto(req: Request) {
    const { usuario } = await exigirSessao(deps, req.cookies ?? {});
    return { origem: deps.origem, agora: deps.agora, usuarioId: usuario.id };
  }

  return {
    async me(req: Request, res: Response): Promise<void> {
      const { organizacaoId } = esquemaMeQuery.parse(req.query);
      const me = await usersService.me(await contexto(req), organizacaoId);
      res.status(200).json(esquemaMe.parse(me));
    },

    async perfil(req: Request, res: Response): Promise<void> {
      const perfil = await usersService.perfil(await contexto(req));
      res.status(200).json(esquemaPerfil.parse(perfil));
    },

    async atualizarPerfil(req: Request, res: Response): Promise<void> {
      const entrada = esquemaPerfilAtualizacao.parse(req.body);
      const perfil = await usersService.atualizarPerfil(await contexto(req), entrada);
      res.status(200).json(esquemaPerfil.parse(perfil));
    },
  };
}
