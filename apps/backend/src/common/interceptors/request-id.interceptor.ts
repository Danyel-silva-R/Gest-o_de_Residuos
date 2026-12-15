import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Observable } from 'rxjs';
import type { RequisicaoAutenticada } from '../tenant/request-context';

export const CABECALHO_REQUEST_ID = 'x-request-id';
const FORMATO_REQUEST_ID = /^[A-Za-z0-9._-]{8,128}$/;

interface RespostaHttp {
  setHeader(nome: string, valor: string): void;
}

/**
 * Um requestId por requisicao (cabecalho `X-Request-Id` valido ou uuid novo),
 * ecoado na resposta e no envelope de erro.
 */
@Injectable()
export class RequestIdInterceptor implements NestInterceptor {
  intercept(contexto: ExecutionContext, proximo: CallHandler): Observable<unknown> {
    if (contexto.getType() !== 'http') {
      return proximo.handle();
    }
    const requisicao = contexto.switchToHttp().getRequest<RequisicaoAutenticada>();
    const resposta = contexto.switchToHttp().getResponse<RespostaHttp>();

    const recebido = requisicao.headers?.[CABECALHO_REQUEST_ID];
    const candidato = typeof recebido === 'string' ? recebido.trim() : '';
    requisicao.requestId = FORMATO_REQUEST_ID.test(candidato) ? candidato : randomUUID();

    if (typeof resposta?.setHeader === 'function') {
      resposta.setHeader('X-Request-Id', requisicao.requestId);
    }
    return proximo.handle();
  }
}

/** Ids vindos de fora nunca servem como chave de negocio: so como correlacao. */
export function requestIdValido(valor: unknown): string | null {
  return typeof valor === 'string' && FORMATO_REQUEST_ID.test(valor.trim()) ? valor.trim() : null;
}
