import { HttpException, HttpStatus } from '@nestjs/common';
import { mascaraObjeto } from '../logs/mascaramento';
import type { RequisicaoAutenticada } from '../tenant/request-context';
import { ErroDeAplicacao } from '../errors/erros';

export interface CorpoDeErro {
  code: string;
  message: string;
  requestId: string;
  fieldErrors?: { field: string; message: string }[];
}

export interface ErroTraduzido {
  status: number;
  corpo: CorpoDeErro;
  cabecalhos: Record<string, string>;
}

const CODIGOS_POR_STATUS: Record<number, string> = {
  400: 'InputInvalid',
  401: 'Unauthenticated',
  403: 'Forbidden',
  404: 'NotFound',
  409: 'Conflict',
  422: 'UnprocessableEntity',
  429: 'TooManyRequests',
  500: 'InternalError',
};

export const CORPO_ERRO_INTERNO: CorpoDeErro = {
  code: 'InternalError',
  message: 'Erro interno. Tente novamente mais tarde.',
  requestId: 'sem-request-id',
};

/**
 * Converte qualquer excecao no envelope C3 { code, message, requestId }.
 * Nunca devolve stack trace, SQL ou nome de tabela.
 *
 * Funcao pura (sem `Logger`) para poder ser testada; quem registra o log
 * mascarado e o filtro (`ErroHttpFilter`).
 */
export function traduzirExcecao(excecao: unknown, requestId: string): ErroTraduzido {
  if (excecao instanceof ErroDeAplicacao) {
    const corpo: CorpoDeErro = {
      code: excecao.code,
      message: excecao.message,
      requestId,
    };
    if (excecao.fieldErrors.length > 0) {
      corpo.fieldErrors = excecao.fieldErrors;
    }
    return {
      status: excecao.httpStatus,
      corpo,
      cabecalhos: { 'Content-Type': 'application/json', ...excecao.headers },
    };
  }

  if (excecao instanceof HttpException) {
    const status = excecao.getStatus();
    const resposta = excecao.getResponse();
    const mensagemBruta =
      typeof resposta === 'string'
        ? resposta
        : (resposta as { message?: string | string[] }).message;
    const message = Array.isArray(mensagemBruta)
      ? mensagemBruta.join('; ')
      : (mensagemBruta ?? excecao.message);
    return {
      status,
      corpo: {
        code: CODIGOS_POR_STATUS[status] ?? 'HttpError',
        message,
        requestId,
      },
      cabecalhos: { 'Content-Type': 'application/json' },
    };
  }

  return {
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    corpo: { ...CORPO_ERRO_INTERNO, requestId },
    cabecalhos: { 'Content-Type': 'application/json' },
  };
}

/**
 * 404 de rota inexistente nao pode chegar com `requestId` placeholder: o
 * envelope sempre carrega o id da requisicao (o filtro ja o garante).
 */

/** Registro de erro para o log: mascarado, nunca com o corpo cru. */
export function resumoParaLog(excecao: unknown, requisicao: RequisicaoAutenticada): unknown {
  return mascaraObjeto({
    requestId: requisicao.requestId,
    rota: requisicao.originalUrl ?? requisicao.url,
    metodo: (requisicao as { method?: string }).method,
    erro:
      excecao instanceof Error
        ? { nome: excecao.name, mensagem: excecao.message }
        : { excecao: String(excecao) },
  });
}
