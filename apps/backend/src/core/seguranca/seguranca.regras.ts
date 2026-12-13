import { createHmac } from 'node:crypto';

/**
 * Funcoes puras de seguranca: nao tocam em banco, relogio proprio nem rede.
 * O relogio entra sempre por parametro para que o teste controle a janela.
 */

export interface TentativaRegistrada {
  /** Instante em que a falha aconteceu. */
  quando: Date;
}

export interface JanelaTentativas {
  /** Quantas falhas a janela aceita antes de bloquear. */
  limite: number;
  /** Tamanho da janela em minutos. */
  janelaMinutos: number;
}

export interface DecisaoTentativas {
  bloqueado: boolean;
  /** Segundos ate a falha mais antiga da janela expirar (header Retry-After). */
  retryAfterSegundos: number;
  /** Falhas dentro da janela agora. */
  falhasNaJanela: number;
}

const MS_POR_MINUTO = 60_000;

export function inicioDaJanela(agora: Date, janelaMinutos: number): Date {
  return new Date(agora.getTime() - janelaMinutos * MS_POR_MINUTO);
}

/**
 * Regra do limite de login: a (limite + 1)-esima tentativa na janela recebe 429.
 * Com limite 5 e janela de 5 min: as 5 primeiras falhas contam; a 6a e recusada.
 */
export function avaliarTentativas(
  tentativas: TentativaRegistrada[],
  { limite, janelaMinutos }: JanelaTentativas,
  agora: Date,
): DecisaoTentativas {
  const inicio = inicioDaJanela(agora, janelaMinutos);
  const naJanela = tentativas
    .filter((t) => t.quando.getTime() > inicio.getTime())
    .sort((a, b) => a.quando.getTime() - b.quando.getTime());

  if (naJanela.length < limite) {
    return { bloqueado: false, retryAfterSegundos: 0, falhasNaJanela: naJanela.length };
  }

  const falhaMaisAntiga = naJanela[0] as TentativaRegistrada;
  const liberaEm = falhaMaisAntiga.quando.getTime() + janelaMinutos * MS_POR_MINUTO;
  const retryAfterSegundos = Math.max(1, Math.ceil((liberaEm - agora.getTime()) / 1000));
  return { bloqueado: true, retryAfterSegundos, falhasNaJanela: naJanela.length };
}

export interface RequisicaoConta {
  metodo: string;
  /** Caminho relativo ao prefixo da API, ex.: /auth/login. */
  caminho: string;
}

/**
 * CSRF so vale para metodos que mudam dados. GET/HEAD/OPTIONS sao leituras
 * (cookies de sessao e CSRF sao HttpOnly, sem terceiro site lendo a resposta).
 */
export function exigeCsrf({ metodo, caminho }: RequisicaoConta): boolean {
  const metodoMaiusculo = metodo.toUpperCase();
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(metodoMaiusculo)) {
    return false;
  }
  // Webhook assinado (etapa 06) autentica por assinatura propria.
  return !(metodoMaiusculo === 'POST' && /^\/webhooks\//.test(caminho));
}

/** Token CSRF chegou pelo cabecalho e confere com o valor emitido? */
export function csrfValido(cabecalho: string | undefined, esperado: string | undefined): boolean {
  if (!cabecalho || !esperado) {
    return false;
  }
  return cabecalho.length === esperado.length && cabecalho === esperado;
}

export interface SessaoGravada {
  expiraEm: Date;
  revogadaEm: Date | null;
  versaoUsuario: number;
  versaoVinculo: number | null;
}

export interface SessaoEsperada {
  versaoUsuario: number;
  /** Versao do vinculo exigido pela rota, quando houver. */
  versaoVinculo: number | null;
}

/** Sessao vale se nao expirou, nao foi revogada e as versoes continuam iguais. */
export function sessaoValida(
  sessao: SessaoGravada,
  esperado: SessaoEsperada,
  agora: Date,
): boolean {
  if (sessao.revogadaEm) {
    return false;
  }
  if (sessao.expiraEm.getTime() <= agora.getTime()) {
    return false;
  }
  if (sessao.versaoUsuario !== esperado.versaoUsuario) {
    return false;
  }
  if (esperado.versaoVinculo !== null && sessao.versaoVinculo !== esperado.versaoVinculo) {
    return false;
  }
  return true;
}

/** Token de recuperacao vale uma vez: nao usado e dentro do prazo. */
export function recuperacaoValida(
  token: { expiraEm: Date; usadaEm: Date | null },
  agora: Date,
): boolean {
  return token.usadaEm === null && token.expiraEm.getTime() > agora.getTime();
}

/** Hash de IP/User-Agent para guardar referencia sem dado pessoal em claro. */
export function hashIdentificador(segredo: string, valor: string): string {
  return createHmac('sha256', segredo).update(valor).digest('hex');
}

/** Papel permite a acao? A etapa 02 acrescenta as demais conferencias. */
export function papelPermite(
  papel: string | null | undefined,
  permitidos: readonly string[],
): boolean {
  return !!papel && permitidos.includes(papel);
}
