import { createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';

/**
 * Assinaturas com os segredos do ambiente (B3).
 *
 * Sem isso, `SESSION_SECRET`/`CSRF_SECRET` eram validados e nunca usados.
 * Aqui eles passam a valer concretamente:
 *
 * - **Cookie de sessao**: o navegador carrega `HMAC-SHA256(sessaoId)`, nunca o
 *   identificador do armazem. Quem tiver acesso ao armazem (dump, Redis aberto)
 *   nao monta cookie valido sem o segredo, e quem copiar o cookie nao descobre
 *   o identificador interno. O map id -> sessao continua sendo o armazem.
 * - **Cookie CSRF**: token aleatorio de 192 bits + tag `HMAC-SHA256` de
 *   `csrfSecret`. Um token inventado (ou de outra instalacao) nao passa na
 *   conferencia, entao o `csrf` deixa de ser um valor opaco sem assinatura.
 *
 * Comparacoes usam `timingSafeEqual` (sem vazamento por tempo).
 */
function hmac(segredo: string, mensagem: string): string {
  return createHmac('sha256', segredo).update(mensagem).digest('base64url');
}

function iguaisEmTempoConstante(a: string, b: string): boolean {
  const esquerda = Buffer.from(a, 'utf8');
  const direita = Buffer.from(b, 'utf8');
  return esquerda.length === direita.length && timingSafeEqual(esquerda, direita);
}

/** Identificador de sessao do proximo login (UUID v4, nunca sai do servidor). */
export function novoIdentificadorDeSessao(): string {
  return randomUUID();
}

/**
 * Identificador de sessao (UUID v4, nunca sai do servidor) e a assinatura que
 * vai no cookie.
 *
 * O armazem guarda a sessao pelo identificador; o cookie carrega
 * `HMAC-SHA256(sessionSecret, id)`. `conferir` procura o identificador cuja
 * assinatura bate com o cookie — comparacao em tempo constante, sem mapa
 * reverso guardado no processo.
 */
export class IdentificadorDeSessao {
  constructor(
    private readonly segredo: string,
    private readonly identificadores: () => readonly string[] = () => [],
  ) {}

  /** Valor do cookie para o identificador guardado no armazem. */
  assinar(sessaoId: string): string {
    return hmac(this.segredo, sessaoId);
  }

  /** Identificador cujo cookie confere; `null` quando o valor foi inventado. */
  conferir(valor: string | undefined): string | null {
    if (typeof valor !== 'string' || valor.length === 0) {
      return null;
    }
    for (const candidato of this.identificadores()) {
      if (iguaisEmTempoConstante(valor, this.assinar(candidato))) {
        return candidato;
      }
    }
    return null;
  }
}

export class TokenDeCsrf {
  constructor(private readonly segredo: string) {}

  /** Token novo: `tag.aleatorio` — tag autentica o aleatorio. */
  emitir(): string {
    const aleatorio = randomBytes(24).toString('base64url');
    return `${hmac(this.segredo, aleatorio)}.${aleatorio}`;
  }

  conferir(token: string | undefined): boolean {
    if (typeof token !== 'string') {
      return false;
    }
    const partes = token.split('.');
    if (partes.length !== 2) {
      return false;
    }
    const [tag, aleatorio] = partes as [string, string];
    return aleatorio.length > 0 && iguaisEmTempoConstante(tag, hmac(this.segredo, aleatorio));
  }
}

export const IDENTIFICADOR_DE_SESSAO = 'IDENTIFICADOR_DE_SESSAO';
export const TOKEN_DE_CSRF = 'TOKEN_DE_CSRF';
