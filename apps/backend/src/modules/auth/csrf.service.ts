import { Injectable } from '@nestjs/common';
import { env } from '../../common/config/env.instance';
import { TokenDeCsrf } from './assinatura';

/**
 * CSRF por double-submit cookie (ARQUITETURA_CODIGO §5): o token vive num
 * cookie `csrf` (SameSite=Lax, Secure em producao) e o cliente o reenvia no
 * cabecalho `X-CSRF-Token`. O interceptor compara os dois — POST/PUT/PATCH/
 * DELETE sem eles respondem 403 antes de qualquer escrita.
 *
 * O token e assinado com `CSRF_SECRET` (`tag.aleatorio`), entao um valor
 * inventado por terceiros nao passa na conferencia (B3).
 */
@Injectable()
export class CsrfService {
  private readonly tokens = new TokenDeCsrf(env.csrfSecret);

  /** Token novo por emissao (o cookie e a resposta trazem o mesmo). */
  novoToken(): string {
    return this.tokens.emitir();
  }

  /** Compara o cabecalho com o cookie; o valor nunca e logado. */
  conferir(cookie: string | undefined, cabecalho: string | undefined): boolean {
    if (typeof cookie !== 'string' || cookie.length === 0) {
      return false;
    }
    if (typeof cabecalho !== 'string' || cabecalho.trim() !== cookie) {
      return false;
    }
    return this.tokens.conferir(cookie);
  }

  get cookieSeguro(): boolean {
    return env.cookieSeguro;
  }
}
