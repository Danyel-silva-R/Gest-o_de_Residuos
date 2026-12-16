/** Excecao de dominio: carrega `code`, status HTTP e erros de campo (CONVENCOES C3). */
export class ErroDeAplicacao extends Error {
  readonly code: string;
  readonly httpStatus: number;
  readonly fieldErrors: { field: string; message: string }[];
  readonly headers: Record<string, string>;

  constructor(
    code: string,
    message: string,
    httpStatus: number,
    extras: {
      fieldErrors?: { field: string; message: string }[];
      headers?: Record<string, string>;
    } = {},
  ) {
    super(message);
    this.name = 'ErroDeAplicacao';
    this.code = code;
    this.httpStatus = httpStatus;
    this.fieldErrors = extras.fieldErrors ?? [];
    this.headers = extras.headers ?? {};
  }
}

export const Erros = {
  entradaInvalida: (fieldErrors: { field: string; message: string }[]) =>
    new ErroDeAplicacao('InputInvalid', 'Entrada invalida.', 400, { fieldErrors }),

  naoAutenticado: (mensagem = 'Sessao ausente ou expirada.') =>
    new ErroDeAplicacao('Unauthenticated', mensagem, 401),

  credenciaisInvalidas: () =>
    new ErroDeAplicacao('CredentialsInvalid', 'E-mail ou senha incorretos.', 401),

  csrfInvalido: () => new ErroDeAplicacao('CsrfInvalid', 'Token CSRF ausente ou invalido.', 403),

  proibido: (mensagem = 'Sem permissao para esta operacao.') =>
    new ErroDeAplicacao('Forbidden', mensagem, 403),

  organizacaoInativa: () =>
    new ErroDeAplicacao('OrganizationInactive', 'Organizacao inativa ou suspensa.', 403),

  /** Recurso inexistente OU de outra organizacao: nunca revelar que existe (404, nunca 403). */
  naoEncontrado: (mensagem = 'Recurso nao encontrado.', code = 'NotFound') =>
    new ErroDeAplicacao(code, mensagem, 404),

  conflito: (mensagem: string, code = 'Conflict') => new ErroDeAplicacao(code, mensagem, 409),

  /**
   * Transicao de estado que a tabela de estados nao permite (aprovar o que ja
   * foi aprovado, rejeitar o que esta na fila): 409 e NADA gravado.
   */
  transicaoInvalida: (mensagem: string) =>
    new ErroDeAplicacao('RequestStateInvalid', mensagem, 409),

  tokenInvalido: (mensagem = 'Token invalido, expirado ou ja utilizado.') =>
    new ErroDeAplicacao('ResetTokenInvalid', mensagem, 400),

  muitasTentativas: (retryAfterSegundos: number) =>
    new ErroDeAplicacao(
      'TooManyLoginAttempts',
      'Muitas tentativas de login. Tente novamente mais tarde.',
      429,
      { headers: { 'Retry-After': String(retryAfterSegundos) } },
    ),

  /**
   * Teto de operacoes de um caso de uso (o POST de solicitacoes, D12). Mesma
   * forma do 429 de login, mas com mensagem propria: nao e tentativa de login.
   */
  muitasTentativasNaOperacao: (retryAfterSegundos: number) =>
    new ErroDeAplicacao(
      'TooManyRequests',
      'Muitas solicitacoes em pouco tempo. Tente novamente mais tarde.',
      429,
      { headers: { 'Retry-After': String(retryAfterSegundos) } },
    ),

  interno: () =>
    new ErroDeAplicacao('InternalError', 'Erro interno. Tente novamente mais tarde.', 500),
};
