/** Validacao do corpo das rotas de auth (zod, sem depender do Nest). */
import { z } from 'zod';
import { senhaValida } from '../../common/security/senha.rules';

const senha = z.string().refine(senhaValida, {
  message: 'senha precisa ter 8+ caracteres, com letra e numero',
});

const email = z.string().trim().toLowerCase().pipe(z.email());

export const esquemaCadastro = z.object({
  nome: z.string().trim().min(2).max(120),
  email,
  senha,
});

export const esquemaLogin = z.object({
  email,
  senha: z.string().min(1).max(128),
  /**
   * Prefeitura em que o usuario esta entrando (id ou slug). CANDIDATA de
   * tenant apenas: o vinculo e reconferido em `membro_organizacao`.
   */
  organization: z.string().trim().min(1).max(200).optional(),
});

export const esquemaRecuperacao = z.object({ email });

export const esquemaConfirmacao = z.object({
  token: z.string().trim().min(16).max(512),
  senha,
});

export const esquemaTrocaDeSenha = z.object({
  senhaAtual: z.string().min(1).max(128),
  senhaNova: senha,
});

export type DadosCadastro = z.infer<typeof esquemaCadastro>;
export type DadosLogin = z.infer<typeof esquemaLogin>;
export type DadosRecuperacao = z.infer<typeof esquemaRecuperacao>;
export type DadosConfirmacao = z.infer<typeof esquemaConfirmacao>;
export type DadosTrocaDeSenha = z.infer<typeof esquemaTrocaDeSenha>;

/** Converte o erro do zod no `fieldErrors` do envelope C3 (sem ecoar o valor). */
export function errosDeCampo(erro: z.ZodError): { field: string; message: string }[] {
  return erro.issues.map((problema) => ({
    field: problema.path.join('.') || 'body',
    message: problema.message,
  }));
}
