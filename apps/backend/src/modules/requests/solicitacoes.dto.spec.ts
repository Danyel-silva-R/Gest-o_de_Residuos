import {
  errosDeCampo,
  esquemaAprovacao,
  esquemaCriacao,
  esquemaListagem,
  esquemaRejeicao,
} from './solicitacoes.dto';

const ORG = '0f0f0f0f-0f0f-4f0f-8f0f-0f0f0f0f0f0f';
const BAIRRO = '1a1a1a1a-1a1a-4a1a-8a1a-1a1a1a1a1a1a';

describe('payloads de /citizen/requests', () => {
  it('aceita a criacao com organizationId, bairroId, endereco e descricao', () => {
    const resultado = esquemaCriacao.safeParse({
      organizationId: ORG,
      bairroId: BAIRRO,
      endereco: { logradouro: 'Rua das Flores', numero: '120', referencia: 'Em frente à praça' },
      descricao: 'Preciso de um contêiner para entulho de reforma.',
    });
    expect(resultado.success).toBe(true);
  });

  it('recusa organizationId que nao e UUID e aponta o campo', () => {
    const resultado = esquemaCriacao.safeParse({
      organizationId: 'prefeitura-a',
      bairroId: BAIRRO,
      endereco: { logradouro: 'Rua das Flores', numero: '120' },
      descricao: 'Preciso de um contêiner para entulho de reforma.',
    });
    expect(resultado.success).toBe(false);
    if (resultado.success) {
      return;
    }
    expect(errosDeCampo(resultado.error)).toEqual([
      { field: 'organizationId', message: 'identificador invalido' },
    ]);
  });

  it('recusa descricao curta e endereco sem numero', () => {
    const resultado = esquemaCriacao.safeParse({
      organizationId: ORG,
      bairroId: BAIRRO,
      endereco: { logradouro: 'Rua das Flores', numero: '' },
      descricao: 'curta',
    });
    expect(resultado.success).toBe(false);
    if (resultado.success) {
      return;
    }
    const campos = errosDeCampo(resultado.error)
      .map((erro) => erro.field)
      .sort();
    expect(campos).toEqual(['descricao', 'endereco.numero']);
  });

  it('a criacao ignora cidadaoId, status e tenantId enviados no corpo', () => {
    const resultado = esquemaCriacao.safeParse({
      organizationId: ORG,
      bairroId: BAIRRO,
      endereco: { logradouro: 'Rua das Flores', numero: '120' },
      descricao: 'Preciso de um contêiner para entulho de reforma.',
      cidadaoId: BAIRRO,
      status: 'APROVADA',
      tenantId: BAIRRO,
    });
    expect(resultado.success).toBe(true);
    if (!resultado.success) {
      return;
    }
    expect(resultado.data).toEqual({
      organizationId: ORG,
      bairroId: BAIRRO,
      endereco: { logradouro: 'Rua das Flores', numero: '120' },
      descricao: 'Preciso de um contêiner para entulho de reforma.',
    });
  });

  it('rejeitar exige motivo (e aponta o campo)', () => {
    expect(esquemaRejeicao.safeParse({ motivo: 'Endereco fora da area de coleta.' }).success).toBe(
      true,
    );
    const semMotivo = esquemaRejeicao.safeParse({});
    expect(semMotivo.success).toBe(false);
    if (semMotivo.success) {
      return;
    }
    expect(errosDeCampo(semMotivo.error)).toEqual([
      { field: 'motivo', message: 'motivo obrigatorio' },
    ]);
    expect(esquemaRejeicao.safeParse({ motivo: '   ' }).success).toBe(false);
  });

  it('o motivo da rejeicao ignora campos de estado enviados no corpo', () => {
    const resultado = esquemaRejeicao.safeParse({
      motivo: 'Endereco fora da area de coleta.',
      status: 'APROVADA',
      organizationId: ORG,
    });
    expect(resultado.success).toBe(true);
    if (!resultado.success) {
      return;
    }
    expect(resultado.data).toEqual({ motivo: 'Endereco fora da area de coleta.' });
  });

  it('a aprovacao so aceita comentario opcional (o status e do servidor)', () => {
    expect(esquemaAprovacao.parse({})).toEqual({});
    expect(esquemaAprovacao.parse({ comentario: 'Vistoria ok.' })).toEqual({
      comentario: 'Vistoria ok.',
    });
    expect(esquemaAprovacao.parse({ comentario: 'Vistoria ok.', status: 'EM_FILA' })).toEqual({
      comentario: 'Vistoria ok.',
    });
  });

  it('lista com pagina e tamanho padrao, e recusa pageSize acima de 100', () => {
    expect(esquemaListagem.parse({})).toEqual({ page: 1, pageSize: 20 });
    expect(esquemaListagem.parse({ page: '2', pageSize: '50' })).toEqual({ page: 2, pageSize: 50 });
    const grande = esquemaListagem.safeParse({ pageSize: 200 });
    expect(grande.success).toBe(false);
    if (grande.success) {
      return;
    }
    expect(errosDeCampo(grande.error)).toEqual([
      { field: 'pageSize', message: expect.any(String) },
    ]);
  });
});
