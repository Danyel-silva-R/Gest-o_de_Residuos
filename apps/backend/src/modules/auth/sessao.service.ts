import { Inject, Injectable } from '@nestjs/common';
import { env } from '../../common/config/env.instance';
import { COOKIE_CSRF, COOKIE_SESSAO, type RespostaHttp } from '../../common/tenant/request-context';
import type { LeitorDeSessao } from '../../common/tenant/sessao.contrato';
import { IdentificadorDeSessao } from './assinatura';
import { CsrfService } from './csrf.service';
import { ARMAZEM_DE_SESSAO, type ArmazemDeSessao, type Sessao } from './estado';

/**
 * Sessao do servidor autenticada por cookie `sid`, e a implementacao do
 * contrato `LeitorDeSessao` que o `TenantInterceptor` injeta.
 *
 * - o cookie **nao carrega o identificador da sessao**: carrega
 *   `HMAC-SHA256(SESSION_SECRET, id)` (B3). Vazar o armazem nao entrega cookie
 *   valido e copiar o cookie nao revela o identificador interno;
 * - `sid` sai `HttpOnly`; `csrf` sai **sem** `HttpOnly` porque o front precisa
 *   ler o valor e ecoa-lo em `X-CSRF-Token` (double-submit, B4);
 * - `Secure` e prefixo `__Host-` somente em producao; `SameSite=Lax`, `Path=/`,
 *   sem `Domain`: o cookie nunca vaza para outro host.
 */
@Injectable()
export class SessaoService implements LeitorDeSessao {
  private readonly assinatura: IdentificadorDeSessao;

  constructor(
    @Inject(ARMAZEM_DE_SESSAO) private readonly armazem: ArmazemDeSessao,
    private readonly csrf: CsrfService,
  ) {
    // R3: a assinatura nao consulta mais a lista de sessoes — o cookie vira a
    // chave do `get` no armazem.
    this.assinatura = new IdentificadorDeSessao(env.sessionSecret);
  }

  async ler(
    token: string,
  ): Promise<{ id: string; usuarioId: string; tenantId?: string | null } | null> {
    // R3: o cookie JA e a chave. `lerPorChave` e um `get` direto — antes cada
    // requisicao listava as sessoes vivas e calculava um HMAC por sessao.
    if (typeof token !== 'string' || token.length === 0) {
      return null;
    }
    const sessao = await this.armazem.lerPorChave(token);
    return sessao
      ? { id: sessao.id, usuarioId: sessao.usuarioId, tenantId: sessao.tenantId ?? null }
      : null;
  }

  /** Emite os dois cookies e devolve o token CSRF (para o corpo quando preciso). */
  emitirCookies(resposta: RespostaHttp, sessao: Sessao): string {
    const maxAgeSegundos = Math.max(0, Math.floor((sessao.expiraEm.getTime() - Date.now()) / 1000));
    const tokenCsrf = this.csrf.novoToken();
    const cookies = [
      this.montarCookie(this.nomeSessao(), this.assinatura.assinar(sessao.id), maxAgeSegundos, {
        httpOnly: true,
      }),
      this.montarCookie(this.nomeCsrf(), tokenCsrf, maxAgeSegundos, { httpOnly: false }),
    ];
    resposta.setHeader('Set-Cookie', cookies);
    return tokenCsrf;
  }

  /** Cookie CSRF para quem ainda nao tem sessao (formulario de login). */
  renovarCsrf(resposta: RespostaHttp): string {
    const token = this.csrf.novoToken();
    resposta.setHeader(
      'Set-Cookie',
      this.montarCookie(this.nomeCsrf(), token, Math.floor(env.sessionExpiraHoras * 3600), {
        httpOnly: false,
      }),
    );
    return token;
  }

  limparCookies(resposta: RespostaHttp): void {
    const cookies = [
      this.montarCookie(this.nomeSessao(), '', 0, { httpOnly: true }),
      this.montarCookie(this.nomeCsrf(), '', 0, { httpOnly: false }),
    ];
    resposta.setHeader('Set-Cookie', cookies);
  }

  nomeSessao(): string {
    return env.cookieSeguro ? `__Host-${COOKIE_SESSAO}` : COOKIE_SESSAO;
  }

  nomeCsrf(): string {
    return env.cookieSeguro ? `__Host-${COOKIE_CSRF}` : COOKIE_CSRF;
  }

  private montarCookie(
    nome: string,
    valor: string,
    maxAgeSegundos: number,
    opcoes: { httpOnly: boolean },
  ): string {
    return [
      `${nome}=${valor}`,
      'Path=/',
      opcoes.httpOnly ? 'HttpOnly' : '',
      'SameSite=Lax',
      env.cookieSeguro ? 'Secure' : '',
      `Max-Age=${maxAgeSegundos}`,
    ]
      .filter((parte) => parte.length > 0)
      .join('; ');
  }
}
