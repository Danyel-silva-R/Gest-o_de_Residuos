import { errosDeCampo, esquemaCadastro, esquemaConfirmacao, esquemaLogin } from './dto';

/** Prova de contrato: o corpo valido passa, o invalido vira `fieldErrors`. */
describe('payloads de auth', () => {
  it('aceita cadastro com email normalizado e senha forte', () => {
    const dados = esquemaCadastro.parse({
      nome: 'DanyelSilva',
      email: '  Danyel@Exemplo.COM ',
      senha: 'Senha@123',
    });
    expect(dados.email).toBe('danyel@exemplo.com');
  });

  it('recusa cadastro com senha fraca apontando o campo', () => {
    const resultado = esquemaCadastro.safeParse({
      nome: 'Danyel',
      email: 'danyel@exemplo.com',
      senha: '12345678',
    });
    expect(resultado.success).toBe(false);
    const campos = errosDeCampo(resultado.error!);
    expect(campos.map((campo) => campo.field)).toEqual(['senha']);
  });

  it('recusa login sem senha e confirmacao com token curto', () => {
    expect(esquemaLogin.safeParse({ email: 'a@b.com' }).success).toBe(false);
    expect(esquemaConfirmacao.safeParse({ token: 'curto', senha: 'Senha@123' }).success).toBe(
      false,
    );
  });

  it('nao ecoa o valor recebido na mensagem de erro', () => {
    const resultado = esquemaLogin.safeParse({ email: 'nao-e-email', senha: 'x' });
    const campos = errosDeCampo(resultado.error!);
    expect(JSON.stringify(campos)).not.toContain('nao-e-email');
  });
});
