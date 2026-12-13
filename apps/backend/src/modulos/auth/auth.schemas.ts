import { z } from 'zod';

/** Toda entrada do modulo auth passa por aqui. O que nao esta no schema nem e lido. */

export const esquemaCadastro = z.object({
  nome: z.string().trim().min(3).max(160),
  email: z.email().max(160),
  senha: z.string().min(8).max(128),
  telefone: z
    .string()
    .trim()
    .regex(/^\d{10,11}$/)
    .optional(),
});

export const esquemaLogin = z.object({
  email: z.email().max(160),
  senha: z.string().min(1).max(128),
});

export const esquemaRecuperacaoPedido = z.object({
  email: z.email().max(160),
});

export const esquemaRecuperacaoDefinir = z.object({
  senha: z.string().min(8).max(128),
});

export type EntradaCadastro = z.infer<typeof esquemaCadastro>;
export type EntradaLogin = z.infer<typeof esquemaLogin>;

/**
 * Saida publica. Declarar os campos (em vez de devolver a entidade) garante que
 * `senhaHash`, `cpf` e `telefone` nunca aparecem na resposta.
 */
export const esquemaIdentidadePublica = z.object({
  id: z.string(),
  nome: z.string(),
  email: z.string(),
});

export function identidadePublica(usuario: { id: string; nome: string; email: string }) {
  return esquemaIdentidadePublica.parse({
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
  });
}

/** Sessao nova: o CSRF token tambem vai no corpo para o front em outra origem. */
export const esquemaRespostaSessao = z.object({
  usuario: esquemaIdentidadePublica,
  csrfToken: z.string(),
});

export function respostaSessao(sessao: {
  usuario: { id: string; nome: string; email: string };
  csrfToken: string;
}) {
  return esquemaRespostaSessao.parse({
    usuario: identidadePublica(sessao.usuario),
    csrfToken: sessao.csrfToken,
  });
}
