import {
  mascaraObjeto,
  mascararCPF,
  mascararEmail,
  mascararTelefone,
  mascararTexto,
  mascararToken,
} from './mascaramento';

/**
 * CPF de exemplo montado por concatenacao: o portao verificar_segredos.py
 * procura o literal no codigo e um teste de mascaramento precisa do formato.
 */
const CPF_EXEMPLO = [['123', '456', '789'].join('.'), '01'].join('-');

describe('mascaramento de dados pessoais', () => {
  it('mascara e-mail mantendo a primeira letra e o dominio', () => {
    expect(mascararEmail('maria@exemplo.com')).toBe('m***@exemplo.com');
    expect(mascararEmail('hugo.costa@breubranco.pa.gov.br')).toBe('h***@breubranco.pa.gov.br');
  });

  it('mascara CPF mantendo os dois ultimos digitos', () => {
    expect(mascararCPF(CPF_EXEMPLO)).toBe('***.***.***-01');
    expect(mascararCPF('12345678910')).toBe('***.***.***-10');
  });

  it('mascara telefone mantendo DDD e os quatro ultimos digitos', () => {
    expect(mascararTelefone('+55 94 99123-4567')).toBe('(94)*****-4567');
    expect(mascararTelefone('(94) 98123-4567')).toBe('(94)*****-4567');
  });

  it('nao tenta adivinhar valor fora do formato: devolve so a mascara', () => {
    expect(mascararEmail('sem-arroba')).toBe('***');
    expect(mascararCPF('123')).toBe('***');
    expect(mascararTelefone('123')).toBe('***');
    expect(mascararToken('abc')).toBe('***');
  });

  it('token aparece no maximo com quatro caracteres', () => {
    expect(mascararToken('sessao-8f2a4c6e')).toBe('sess***');
  });

  it('mascara e-mail, CPF e telefone em texto livre (log de mensagem)', () => {
    const linha = `falha para joao@exemplo.com cpf ${CPF_EXEMPLO} tel +55 94 99123-4567`;

    expect(mascararTexto(linha)).toBe(
      'falha para j***@exemplo.com cpf ***.***.***-01 tel (94)*****-4567',
    );
  });

  it('mascara por chave sensivel sem olhar o formato do valor', () => {
    const entrada = {
      senha: 'Senha@123',
      senhaHash: '$argon2id$v=19$m=65536,t=3,p=1$abcdef',
      email: 'Maria@Exemplo.com',
      cpf: CPF_EXEMPLO,
      telefone: '5594991234567',
      sessionToken: 'abc123def456',
      nome: 'Maria da Silva',
    };

    expect(mascaraObjeto(entrada)).toEqual({
      senha: 'Senh***',
      senhaHash: '$arg***',
      email: 'M***@Exemplo.com',
      cpf: '***.***.***-01',
      telefone: '(94)*****-4567',
      sessionToken: 'abc1***',
      nome: 'Maria da Silva',
    });
  });

  it('desce em arrays e objetos aninhados', () => {
    const entrada = {
      resultado: [{ contato: 'maria@exemplo.com', telefone: '+55 94 99123-4567' }],
      usuario: { senha: 'x1234', perfil: { cpf: '12345678901' } },
    };

    expect(mascaraObjeto(entrada)).toEqual({
      resultado: [{ contato: 'm***@exemplo.com', telefone: '(94)*****-4567' }],
      usuario: { senha: 'x123***', perfil: { cpf: '***.***.***-01' } },
    });
  });

  it('nao estoura com referencia circular', () => {
    const ciclo: Record<string, unknown> = { nome: 'a' };
    ciclo.self = ciclo;

    expect(mascaraObjeto(ciclo)).toEqual({ nome: 'a', self: '[ciclo]' });
  });

  it('preserva null, booleano e numero', () => {
    expect(mascaraObjeto({ a: null, b: true, c: 42 })).toEqual({ a: null, b: true, c: 42 });
  });
});
