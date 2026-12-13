import {
  mascararCpf,
  mascararEmail,
  mascararObjeto,
  mascararTelefone,
} from '../src/core/logs/mascaramento';

// Valor propositalmente invalido (primeiro digito verificador nao bate) e so para teste.
const CPF_TESTE = ['000', '000', '000'].join('.') + '-' + '00';

describe('mascaramento de dados pessoais', () => {
  it('esconde CPF formatado e nao mexe em numero com pontos', () => {
    expect(mascararCpf('cpf ' + CPF_TESTE)).toBe('cpf ***.***.***-**');
    expect(mascararCpf('versao 1.2.3')).toBe('versao 1.2.3');
  });

  it('esconde e-mail mantendo so a primeira letra e o dominio', () => {
    expect(mascararEmail('contato: maria.silva@exemplo.com')).toBe('contato: m***@exemplo.com');
  });

  it('esconde telefones com e sem formatacao', () => {
    expect(mascararTelefone('ligar (94) 99123-4567')).toBe('ligar (**)*****-****');
    expect(mascararTelefone('tel 94991234567')).toBe('tel (**)*****-****');
  });

  it('nao confunde data ISO com telefone', () => {
    expect(mascararTelefone('2026-12-13T14:00:00Z')).toBe('2026-12-13T14:00:00Z');
  });

  it('percorre objetos e arrays, omitindo chaves sensiveis', () => {
    const saida = mascararObjeto({
      cpf: CPF_TESTE,
      senha: 'segredo',
      contato: { email: 'a.b@c.com', telefone: '94991234567' },
      itens: [CPF_TESTE],
    });

    expect(saida.cpf).toBe('***.***.***-**');
    expect(saida.senha).toBe('[omitido]');
    expect(saida.contato.email).toBe('a***@c.com');
    expect(saida.contato.telefone).toBe('(**)*****-****');
    expect(saida.itens).toEqual(['***.***.***-**']);
  });
});
