const failures = {
  network: 'Não foi possível conectar ao servidor.',
  timeout: 'O servidor não respondeu a tempo.',
  cancelled: 'Consulta cancelada.',
  invalid: 'A resposta não corresponde ao formato esperado.',
  configuration: 'Confira a configuração da API.',
  http: 'O servidor não conseguiu atender à solicitação.',
};
const messages: Record<number, string> = {
  400: 'Requisição inválida.',
  401: 'É necessário entrar para continuar.',
  403: 'Acesso negado.',
  404: 'Recurso não encontrado.',
  409: 'Há um conflito com o estado atual.',
  422: 'Verifique os dados enviados.',
  429: 'Muitas requisições. Aguarde antes de tentar novamente.',
  500: 'Falha interna do servidor.',
  502: 'Falha na comunicação entre servidores.',
  503: 'Serviço temporariamente indisponível.',
  504: 'O servidor intermediário excedeu o tempo de espera.',
};
export class ApiError extends Error {
  constructor(
    readonly kind: keyof typeof failures,
    readonly status?: number,
  ) {
    super(status ? (messages[status] ?? failures.http) : failures[kind]);
    this.name = 'ApiError';
  }
}
