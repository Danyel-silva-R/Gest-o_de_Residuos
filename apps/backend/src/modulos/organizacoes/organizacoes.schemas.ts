import { z } from 'zod';

/** Entrada/saida do modulo organizacoes. Nada fora do schema sai na resposta. */

export const esquemaOrganizacaoPublica = z.object({
  id: z.string(),
  nome: z.string(),
  slug: z.string(),
  descricao: z.string().nullable(),
  municipios: z.array(z.string()),
});

export type OrganizacaoPublica = z.infer<typeof esquemaOrganizacaoPublica>;

export const esquemaConfiguracaoPublica = z.object({
  prazoDias: z.number(),
  prorrogacaoDias: z.number(),
  horarioAtendimento: z.string().nullable(),
});

export type ConfiguracaoPublica = z.infer<typeof esquemaConfiguracaoPublica>;

export const esquemaListaPublica = z.object({
  dados: z.array(esquemaOrganizacaoPublica),
  meta: z.object({ page: z.number(), pageSize: z.number(), total: z.number() }),
});

export const esquemaBairroPublico = z.object({
  id: z.string(),
  nome: z.string(),
  slug: z.string(),
});

export type BairroPublico = z.infer<typeof esquemaBairroPublico>;

export const esquemaBairroAdministrativo = z.object({
  id: z.string(),
  nome: z.string(),
  slug: z.string(),
  ativo: z.boolean(),
});

export const esquemaListaBairros = z.object({
  dados: z.array(esquemaBairroPublico),
});

export const esquemaBairroCriacao = z.object({
  nome: z.string().trim().min(2).max(120),
});

export const esquemaBairroAtualizacao = z
  .object({
    nome: z.string().trim().min(2).max(120).optional(),
    ativo: z.boolean().optional(),
  })
  .refine((v) => v.nome !== undefined || v.ativo !== undefined, {
    message: 'Informe ao menos um campo para atualizar.',
  });

export type EntradaBairroCriacao = z.infer<typeof esquemaBairroCriacao>;
export type EntradaBairroAtualizacao = z.infer<typeof esquemaBairroAtualizacao>;
