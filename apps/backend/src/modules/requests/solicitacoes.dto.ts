/** Validacao da entrada das rotas do cidadao (zod, sem depender do Nest). */
import { z } from 'zod';
import { Erros } from '../../common/errors/erros';

const uuid = z.uuid({ message: 'identificador invalido' });

/**
 * `GET /citizen/requests`: paginacao 1..100 e filtro de situacao (CONVENCOES
 * C2). `organizationId` e FILTRO opcional de leitura — nunca autoridade: a
 * sessao decide o cidadao e, na escrita, o vinculo decide a organizacao.
 */
export const esquemaListagem = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  organizationId: uuid.optional(),
  situacao: z
    .enum([
      'PENDENTE',
      'APROVADA',
      'REJEITADA',
      'EM_FILA',
      'AGENDADA',
      'EM_ATENDIMENTO',
      'CONCLUIDA',
      'CANCELADA',
    ])
    .optional(),
});

/**
 * `POST /citizen/requests` (API_HTTP.md E3): `organizationId`, `bairroId`,
 * endereco e descricao. O usuario NUNCA vem daqui: `cidadaoId` e sempre o da
 * sessao.
 */
export const esquemaCriacao = z.object({
  organizationId: uuid,
  bairroId: uuid,
  endereco: z.object({
    logradouro: z.string().trim().min(1, { message: 'logradouro obrigatorio' }).max(200),
    numero: z.string().trim().min(1, { message: 'numero obrigatorio' }).max(20),
    complemento: z.string().trim().max(120).optional(),
    referencia: z.string().trim().max(200).optional(),
  }),
  descricao: z
    .string()
    .trim()
    .min(10, { message: 'descricao precisa de ao menos 10 caracteres' })
    .max(2000),
});

export type DadosListagem = z.infer<typeof esquemaListagem>;
export type DadosCriacao = z.infer<typeof esquemaCriacao>;

/**
 * `POST /citizen/requests` (API_HTTP.md E3): `organizationId`, `bairroId`,
 * endereco e descricao. O usuario NUNCA vem daqui: `cidadaoId` e sempre o da
 * sessao. A organizacao do corpo pode ser qualquer uma ATIVA — o cidadao nao
 * precisa de historico nela para pedir — e e conferida no banco antes de virar
 * tenant (D12).
 */

/**
 * Converte o erro do zod no `fieldErrors` do envelope C3 (CONVENCOES C3). A
 * mensagem e a do esquema (em portugues, sem ecoar o valor recebido).
 */
export function errosDeCampo(erro: z.ZodError): { field: string; message: string }[] {
  return erro.issues.map((problema) => ({
    field: problema.path.join('.') || 'body',
    message: problema.message,
  }));
}

/** Valida a entrada e responde 400 (envelope C3) listando os campos invalidos. */
export function validarEntrada<T>(esquema: z.ZodType<T>, entrada: unknown): T {
  const resultado = esquema.safeParse(entrada);
  if (!resultado.success) {
    throw Erros.entradaInvalida(errosDeCampo(resultado.error));
  }
  return resultado.data;
}
