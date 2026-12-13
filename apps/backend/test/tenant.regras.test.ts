import {
  organizacaoDaUrlConfere,
  organizacaoPodeSerConsultadaPublicamente,
} from '../src/core/tenant/tenant.regras';
import {
  podeGerenciarBairros,
  permissoesEfetivas,
} from '../src/modulos/organizacoes/organizacoes.regras';

const ORG_A = '0190a000-0000-7000-8000-00000000000a';
const ORG_B = '0190a000-0000-7000-8000-00000000000b';

describe('isolamento por organizacao (tenant)', () => {
  it('URL com a organizacao do proprio vinculo confere', () => {
    expect(organizacaoDaUrlConfere(ORG_A, ORG_A)).toBe(true);
  });

  it('URL com organizacao de outro vinculo nao confere (vira 404 na rota)', () => {
    expect(organizacaoDaUrlConfere(ORG_B, ORG_A)).toBe(false);
  });

  it('URL sem organizacao e usuario sem vinculo nao confere', () => {
    expect(organizacaoDaUrlConfere(ORG_A, undefined)).toBe(false);
    expect(organizacaoDaUrlConfere(undefined, undefined)).toBe(true);
  });
});

describe('bairros: leitura publica x escrita administrativa', () => {
  const vinculoAdmin = (ativa: boolean) => ({
    organizacaoId: ORG_A,
    papel: 'administrador' as const,
    ativo: true,
    organizacao: { ativa },
  });

  it('leitura sem sessao so para organizacao ativa', () => {
    expect(organizacaoPodeSerConsultadaPublicamente({ ativa: true })).toBe(true);
    expect(organizacaoPodeSerConsultadaPublicamente({ ativa: false })).toBe(false);
    expect(organizacaoPodeSerConsultadaPublicamente(null)).toBe(false);
  });

  it('administrador do vinculo edita bairros da propria organizacao ativa', () => {
    expect(podeGerenciarBairros(vinculoAdmin(true), ORG_A)).toBe(true);
  });

  it.each([
    ['operador', { ...vinculoAdmin(true), papel: 'operador' as const }],
    ['vinculo inativo', { ...vinculoAdmin(true), ativo: false }],
    ['organizacao inativa', vinculoAdmin(false)],
    ['sem vinculo', null],
  ])('%s nao edita bairros (403 ou 404, nunca 201)', (_nome, vinculo) => {
    expect(podeGerenciarBairros(vinculo, ORG_A)).toBe(false);
  });

  it('URL de outra organizacao nunca e aceita para escrita', () => {
    expect(podeGerenciarBairros(vinculoAdmin(true), ORG_B)).toBe(false);
  });

  it('permissoes efetivas por papel', () => {
    expect(permissoesEfetivas('administrador')).toContain('bairros:gerenciar');
    expect(permissoesEfetivas('operador')).not.toContain('bairros:gerenciar');
    expect(permissoesEfetivas(null)).toEqual([]);
  });
});
