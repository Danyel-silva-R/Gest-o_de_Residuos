import {
  avaliarTentativas,
  csrfValido,
  exigeCsrf,
  sessaoValida,
} from '../src/core/seguranca/seguranca.regras';

const AGORA = new Date('2026-12-13T12:00:00.000Z');
const minutosAtras = (n: number): Date => new Date(AGORA.getTime() - n * 60_000);

describe('regra do limite de falhas de login (5 por 5 min)', () => {
  const config = { limite: 5, janelaMinutos: 5 };

  it.each([
    [0, false],
    [4, false],
    [5, true],
    [6, true],
  ])('%i falhas na janela => bloqueado=%s', (quantidade, esperado) => {
    const tentativas = Array.from({ length: quantidade }, () => ({ quando: minutosAtras(1) }));

    expect(avaliarTentativas(tentativas, config, AGORA).bloqueado).toBe(esperado);
  });

  it('falhas fora da janela de 5 minutos nao contam', () => {
    const tentativas = Array.from({ length: 5 }, () => ({ quando: minutosAtras(6) }));

    expect(avaliarTentativas(tentativas, config, AGORA).bloqueado).toBe(false);
  });

  it('Retry-After aponta para quando a falha mais antiga sai da janela', () => {
    const tentativas = [
      { quando: minutosAtras(4) },
      { quando: minutosAtras(3) },
      { quando: minutosAtras(2) },
      { quando: minutosAtras(1) },
      { quando: new Date(AGORA) },
    ];

    const decisao = avaliarTentativas(tentativas, config, AGORA);

    expect(decisao.bloqueado).toBe(true);
    expect(decisao.retryAfterSegundos).toBe(60);
  });

  it('senha certa na 6a tentativa dentro da janela nao passa: a regra nao olha a senha', () => {
    const tentativas = Array.from({ length: 6 }, () => ({ quando: minutosAtras(1) }));

    expect(avaliarTentativas(tentativas, config, AGORA).bloqueado).toBe(true);
  });
});

describe('exigencia de CSRF', () => {
  it.each(['POST', 'PUT', 'PATCH', 'DELETE'])('%s exige token', (metodo) => {
    expect(exigeCsrf({ metodo, caminho: '/organizacoes/x/bairros' })).toBe(true);
  });

  it.each(['GET', 'HEAD', 'OPTIONS'])('%s nao exige token', (metodo) => {
    expect(exigeCsrf({ metodo, caminho: '/me' })).toBe(false);
  });

  it('webhook assinado e a unica excecao de POST', () => {
    expect(exigeCsrf({ metodo: 'POST', caminho: '/webhooks/provedor' })).toBe(false);
    expect(exigeCsrf({ metodo: 'POST', caminho: '/auth/login' })).toBe(true);
  });

  it('cookie sem cabecalho, cabecalho diferente ou vazio => invalido', () => {
    expect(csrfValido(undefined, 'abc')).toBe(false);
    expect(csrfValido('abc', undefined)).toBe(false);
    expect(csrfValido('abc', 'abd')).toBe(false);
    expect(csrfValido('', '')).toBe(false);
    expect(csrfValido('abc', 'abc')).toBe(true);
  });
});

describe('validade da sessao', () => {
  const base = {
    expiraEm: new Date(AGORA.getTime() + 3_600_000),
    revogadaEm: null,
    versaoUsuario: 2,
    versaoVinculo: 1,
  };

  it('sessao vigente e nao revogada vale', () => {
    expect(sessaoValida(base, { versaoUsuario: 2, versaoVinculo: null }, AGORA)).toBe(true);
  });

  it('sessao revogada (logout / encerrar sessões) nao vale', () => {
    const revogada = { ...base, revogadaEm: AGORA };

    expect(sessaoValida(revogada, { versaoUsuario: 2, versaoVinculo: null }, AGORA)).toBe(false);
  });

  it('sessao expirada nao vale', () => {
    const expirada = { ...base, expiraEm: new Date(AGORA.getTime() - 1) };

    expect(sessaoValida(expirada, { versaoUsuario: 2, versaoVinculo: null }, AGORA)).toBe(false);
  });

  it('trocar a senha (versao nova) invalida sessoes antigas', () => {
    expect(sessaoValida(base, { versaoUsuario: 3, versaoVinculo: null }, AGORA)).toBe(false);
  });
});
