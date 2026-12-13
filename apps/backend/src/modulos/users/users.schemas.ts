import { z } from 'zod';

/** Query de GET /me: quando vem, a organizacao precisa ser um vinculo do usuario. */
export const esquemaMeQuery = z.object({
  organizacaoId: z.uuid().optional(),
});

/** GET /me: identidade, vinculo ativo e permissoes efetivas. Sem hash de senha. */
export const esquemaMe = z.object({
  id: z.string(),
  nome: z.string(),
  email: z.string(),
  telefone: z.string().nullable(),
  vinculos: z.array(
    z.object({
      organizacaoId: z.string(),
      organizacaoNome: z.string().nullable(),
      papel: z.string(),
      ativo: z.boolean(),
    }),
  ),
  permissoes: z.array(z.string()),
});

export type RespostaMe = z.infer<typeof esquemaMe>;

/** Perfil: o titular edita nome e telefone. CPF fica fora ate a Secretaria exigir. */
export const esquemaPerfilAtualizacao = z
  .object({
    nome: z.string().trim().min(3).max(160).optional(),
    telefone: z
      .string()
      .trim()
      .regex(/^\d{10,11}$/)
      .nullable()
      .optional(),
  })
  .refine((v) => v.nome !== undefined || v.telefone !== undefined, {
    message: 'Informe ao menos um campo para atualizar.',
  });

export type EntradaPerfil = z.infer<typeof esquemaPerfilAtualizacao>;

export const esquemaPerfil = z.object({
  id: z.string(),
  nome: z.string(),
  email: z.string(),
  telefone: z.string().nullable(),
});

export type RespostaPerfil = z.infer<typeof esquemaPerfil>;
