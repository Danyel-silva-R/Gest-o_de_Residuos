import { randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { env } from '../../common/config/env.instance';

/**
 * CSRF por double-submit cookie (ARQUITETURA_CODIGO §5): o token vive num
 * cookie `csrf` (SameSite=Lax, Secure em producao) e o cliente o reenvia no
 * cabecalho `X-CSRF-Token`. O interceptor compara os dois — POST/PUT/PATCH/
 * DELETE sem eles respondem 403 antes de qualquer escrita.
 */
@Injectable()
export class CsrfService {
  /** Token novo por sessao; 192 bits em base64url. */
  novoToken(): string {
    return randomBytes(24).toString('base64url');
  }

  /** Compara o cabecalho com o cookie; o valor nunca e logado. */
  conferir(cookie: string | undefined, cabecalho: string | undefined): boolean {
    return (
      typeof cookie === 'string' &&
      cookie.length >= 16 &&
      typeof cabecalho === 'string' &&
      cabecalho.trim() === cookie
    );
  }

  get cookieSeguro(): boolean {
    return env.cookieSeguro;
  }
}
