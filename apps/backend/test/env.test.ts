import { carregarEnv } from '../src/config/env';

describe('configuracao de ambiente', () => {
  it('usa valores padrao quando as variaveis nao existem', () => {
    const env = carregarEnv({});

    expect(env.porta).toBe(3001);
    expect(env.appEnv).toBe('desenvolvimento');
    expect(env.producao).toBe(false);
  });

  it('separa CORS_ORIGINS por virgula e ignora espacos', () => {
    const env = carregarEnv({ CORS_ORIGINS: 'http://localhost:3000, https://residuos.ifpa.br' });

    expect(env.corsOrigins).toEqual(['http://localhost:3000', 'https://residuos.ifpa.br']);
  });

  it('rejeita "*" no CORS em producao', () => {
    expect(() => carregarEnv({ APP_ENV: 'producao', CORS_ORIGINS: '*' })).toThrow(/CORS_ORIGINS/);
  });

  it('rejeita segredo padrao em producao', () => {
    expect(() => carregarEnv({ APP_ENV: 'producao', CORS_ORIGINS: 'https://x.org' })).toThrow(
      /SESSAO_SEGREDO/,
    );
  });

  it('rejeita porta invalida', () => {
    expect(() => carregarEnv({ APP_PORT: 'abc' })).toThrow(/Ambiente invalido/);
  });
});
