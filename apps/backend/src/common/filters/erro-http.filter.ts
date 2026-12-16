import { ArgumentsHost, Catch, ExceptionFilter, Logger } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { randomUUID } from 'node:crypto';
import { requestIdValido } from '../interceptors/request-id.interceptor';
import type { RequisicaoAutenticada } from '../tenant/request-context';
import { resumoParaLog, traduzirExcecao } from './traduzir-excecao';

/**
 * Filtro global: qualquer excecao vira o envelope C3 e, em 5xx, um log
 * mascarado. O cliente nunca ve stack trace, SQL ou nome de tabela.
 */
@Catch()
export class ErroHttpFilter implements ExceptionFilter {
  private readonly logger = new Logger('ErroHttp');

  constructor(private readonly adapterHost: HttpAdapterHost) {}

  catch(excecao: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.adapterHost;
    const contexto = host.switchToHttp();
    const requisicao = contexto.getRequest<RequisicaoAutenticada>();
    // Rota inexistente nao passa por interceptor: gera o id aqui para que
    // TODA resposta de erro carregue `requestId` e o cabecalho correspondente.
    const requestId = requestIdValido(requisicao.requestId) ?? randomUUID();
    requisicao.requestId = requestId;

    const traduzido = traduzirExcecao(excecao, requestId);

    for (const [nome, valor] of Object.entries(traduzido.cabecalhos)) {
      httpAdapter.setHeader(contexto.getResponse(), nome, valor);
    }
    httpAdapter.setHeader(contexto.getResponse(), 'X-Request-Id', requestId);

    if (traduzido.status >= 500) {
      this.logger.error(JSON.stringify(resumoParaLog(excecao, requisicao)));
    }

    httpAdapter.reply(contexto.getResponse(), traduzido.corpo, traduzido.status);
  }
}
