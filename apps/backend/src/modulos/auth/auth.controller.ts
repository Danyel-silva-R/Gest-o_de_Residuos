import type { Request, Response } from 'express';
import type { DependenciasApp } from '../../core/sessao/contexto';
import { logger } from '../../config/logger';
import { mascararObjeto } from '../../core/logs/mascaramento';
import { ErroAplicacao } from '../../core/erros/erro-aplicacao';
import { gravarCookiesSessao, limparCookiesSessao } from '../../core/sessao/cookies';
import { exigirSessao } from '../../core/sessao/contexto';
import {
  authService,
  hashDispositivo,
  hashIp,
  type ContextoAuth,
  type SessaoEmitida,
} from './auth.service';
import {
  esquemaCadastro,
  esquemaLogin,
  esquemaRecuperacaoDefinir,
  esquemaRecuperacaoPedido,
  respostaSessao,
} from './auth.schemas';

/**
 * Controller: converte req em entrada tipada (zod), chama o service e escreve
 * a resposta. Sem query e sem regra.
 */

function contexto(deps: DependenciasApp, req: Request): ContextoAuth {
  return {
    ambiente: deps.ambiente,
    origem: deps.origem,
    agora: deps.agora,
    ipHash: hashIp(deps.ambiente, req.ip),
    dispositivoHash: hashDispositivo(deps.ambiente, req.header('user-agent')),
  };
}

function emitirSessao(
  deps: DependenciasApp,
  res: Response,
  sessao: SessaoEmitida,
  status: number,
): void {
  gravarCookiesSessao(
    res,
    deps.ambiente,
    { token: sessao.token, maxAgeMs: sessao.maxAgeMs },
    { token: sessao.csrfToken, maxAgeMs: sessao.csrfMaxAgeMs },
  );
  res.status(status).json(respostaSessao(sessao));
}

export function criarAuthController(deps: DependenciasApp) {
  return {
    async cadastro(req: Request, res: Response): Promise<void> {
      const sessao = await authService.cadastrar(
        contexto(deps, req),
        esquemaCadastro.parse(req.body),
      );
      emitirSessao(deps, res, sessao, 201);
    },

    async login(req: Request, res: Response): Promise<void> {
      const sessao = await authService.login(contexto(deps, req), esquemaLogin.parse(req.body));
      emitirSessao(deps, res, sessao, 200);
    },

    async logout(req: Request, res: Response): Promise<void> {
      const { sessao } = await exigirSessao(deps, req.cookies ?? {});
      await authService.logout(contexto(deps, req), sessao.id);
      limparCookiesSessao(res, deps.ambiente);
      res.status(204).end();
    },

    async encerrarSessoes(req: Request, res: Response): Promise<void> {
      const { usuario } = await exigirSessao(deps, req.cookies ?? {});
      await authService.encerrarSessoes(contexto(deps, req), usuario.id);
      limparCookiesSessao(res, deps.ambiente);
      res.status(204).end();
    },

    /**
     * Emite o token de uso unico. A entrega ao usuario e decisao pendente
     * (ver relatorio): a resposta confirma, em 202, sem devolver o token.
     * O log registra apenas o e-mail mascarado e o resultado.
     */
    async recuperacao(req: Request, res: Response): Promise<void> {
      const entrada = esquemaRecuperacaoPedido.parse(req.body);
      // Sem canal de entrega decidido, o token apenas nasce e e descartado.
      const { emitido, expiraEm } = await authService.solicitarRecuperacao(
        contexto(deps, req),
        entrada.email,
        async () => undefined,
      );
      logger().info(
        mascararObjeto({
          email: entrada.email,
          emissaoRecuperacao: emitido ? 'emitido' : 'ignorado',
        }),
        'pedido de recuperacao de senha',
      );
      res.status(202).json({
        message: 'Se o e-mail estiver cadastrado, a recuperacao sera enviada.',
        expiraEm: expiraEm.toISOString(),
      });
    },

    async definirSenha(req: Request, res: Response): Promise<void> {
      const { senha } = esquemaRecuperacaoDefinir.parse(req.body);
      const bruto = (req.params as Record<string, unknown>).token;
      const token = typeof bruto === 'string' ? bruto : '';
      if (token.length < 16 || token.length > 128) {
        throw ErroAplicacao.entradaInvalida(
          [{ field: 'token', message: 'Token de recuperacao invalido.' }],
          'Token de recuperacao invalido ou expirado.',
        );
      }
      await authService.definirSenha(contexto(deps, req), token, senha);
      limparCookiesSessao(res, deps.ambiente);
      res.status(204).end();
    },
  };
}
