import { Inject, Injectable } from '@nestjs/common';
import { env } from '../../common/config/env.instance';
import { COOKIE_CSRF, COOKIE_SESSAO, type RespostaHttp } from '../../common/tenant/request-context';
import type { LeitorDeSessao } from '../../common/tenant/sessao.contrato';
import { CsrfService } from './csrf.service';
import { ARMAZEM_DE_SESSAO, type ArmazemDeSessao, type Sessao } from './estado';

/**
 * Sessao do servidor autenticada por cookie HttpOnly `sid`, e a implementacao
 * do contrato `LeitorDeSessao` que o `TenantInterceptor` injeta.
 *
 * - `Secure` e prefixo `__Host-` somente em producao;
 * - `SameSite=Lax`, `Path=/`, sem `Domain`: o cookie nunca vaza para outro host;
 * - o cookie CSRF acompanha a sessao e e reenviado no cabecalho `X-CSRF-Token`.
 */
@Injectable()
export class SessaoService implements LeitorDeSessao {
  constructor(
    @Inject(ARMAZEM_DE_SESSAO) private readonly armazem: ArmazemDeSessao,
    private readonly csrf: CsrfService,
  ) {}

  async ler(
    token: string,
  ): Promise<{ id: string; usuarioId: string; tenantId?: string | null } | null> {
    const sessao = await this.armazem.ler(token);
    return sessao
      ? { id: sessao.id, usuarioId: sessao.usuarioId, tenantId: sessao.tenantId ?? null }
      : null;
  }

  /** Emite os dois cookies e devolve o token CSRF (para o corpo quando preciso). */
  emitirCookies(resposta: RespostaHttp, sessao: Sessao): string {
    const maxAgeSegundos = Math.max(0, Math.floor((sessao.expiraEm.getTime() - Date.now()) / 1000));
    const tokenCsrf = this.csrf.novoToken();
    const cookies = [
      this.montarCookie(this.nomeSessao(), sessao.id, maxAgeSegundos),
      this.montarCookie(this.nomeCsrf(), tokenCsrf, maxAgeSegundos),
    ];
    resposta.setHeader('Set-Cookie', cookies);
    return tokenCsrf;
  }

  /** Cookie CSRF para quem ainda nao tem sessao (formulario de login). */
  renovarCsrf(resposta: RespostaHttp): string {
    const token = this.csrf.novoToken();
    resposta.setHeader(
      'Set-Cookie',
      this.montarCookie(this.nomeCsrf(), token, Math.floor(env.sessionExpiraHoras * 3600)),
    );
    return token;
  }

  limparCookies(resposta: RespostaHttp): void {
    const cookies = [
      this.montarCookie(this.nomeSessao(), '', 0),
      this.montarCookie(this.nomeCsrf(), '', 0),
    ];
    resposta.setHeader('Set-Cookie', cookies);
  }

  nomeSessao(): string {
    return env.cookieSeguro ? `__Host-${COOKIE_SESSAO}` : COOKIE_SESSAO;
  }

  nomeCsrf(): string {
    return env.cookieSeguro ? `__Host-${COOKIE_CSRF}` : COOKIE_CSRF;
  }

  private montarCookie(nome: string, valor: string, maxAgeSegundos: number): string {
    return [
      `${nome}=${valor}`,
      'Path=/',
      'HttpOnly',
      'SameSite=Lax',
      env.cookieSeguro ? 'Secure' : '',
      `Max-Age=${maxAgeSegundos}`,
    ]
      .filter((parte) => parte.length > 0)
      .join('; ');
  }
}
