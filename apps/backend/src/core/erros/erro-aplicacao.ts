export interface CampoInvalido {
  field: string;
  message: string;
}

export interface OpcoesErro {
  code: string;
  httpStatus: number;
  message: string;
  fieldErrors?: CampoInvalido[];
}

/** Erro de negocio ou de entrada. O filtro do Express converte no formato padrao. */
export class ErroAplicacao extends Error {
  readonly code: string;
  readonly httpStatus: number;
  readonly fieldErrors?: CampoInvalido[];

  constructor({ code, httpStatus, message, fieldErrors }: OpcoesErro) {
    super(message);
    this.name = 'ErroAplicacao';
    this.code = code;
    this.httpStatus = httpStatus;
    this.fieldErrors = fieldErrors;
  }

  static entradaInvalida(fieldErrors: CampoInvalido[], message = 'Dados invalidos.') {
    return new ErroAplicacao({ code: 'EntradaInvalida', httpStatus: 400, message, fieldErrors });
  }

  static naoAutenticado(message = 'Faca login para continuar.') {
    return new ErroAplicacao({ code: 'NaoAutenticado', httpStatus: 401, message });
  }

  static semPermissao(message = 'Sem permissao para esta acao.') {
    return new ErroAplicacao({ code: 'SemPermissao', httpStatus: 403, message });
  }

  static naoEncontrado(message = 'Recurso nao encontrado.') {
    return new ErroAplicacao({ code: 'NaoEncontrado', httpStatus: 404, message });
  }

  static conflito(code: string, message: string) {
    return new ErroAplicacao({ code, httpStatus: 409, message });
  }

  static limiteExcedido(message = 'Muitas tentativas. Aguarde um instante.') {
    return new ErroAplicacao({ code: 'LimiteExcedido', httpStatus: 429, message });
  }
}
