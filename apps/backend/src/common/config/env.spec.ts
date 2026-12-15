import { AmbienteInvalidoError, validarAmbiente } from './env';

const URL_APP = 'postgresql://residuos_app:senha@127.0.0.1:5432/residuos?schema=public';
const URL_OWNER = 'postgresql://residuos_owner:senha@127.0.0.1:5432/residuos?schema=public';
const URL_PLATAFORMA = 'postgresql://residuos_platform:senha@127.0.0.1:5432/residuos?schema=public';

const ambienteValido: NodeJS.ProcessEnv = {
  DATABASE_URL: URL_APP,
  MIGRATION_DATABASE_URL: URL_OWNER,
  PLATFORM_DATABASE_URL: URL_PLATAFORMA,
  SESSION_SECRET: 'segredo-de-sessao-bem-longo',
  CSRF_SECRET: 'segredo-csrf-bem-longo-tambem',
  CORS_ORIGINS: 'http://localhost:3000',
};

describe('validacao do ambiente na subida', () => {
  it('aceita o ambiente completo e aplica os padroes documentados', () => {
    const env = validarAmbiente(ambienteValido);

    expect(env.porta).toBe(3001);
    expect(env.appEnv).toBe('dev');
    expect(env.corsOrigins).toEqual(['http://localhost:3000']);
    expect(env.loginMaxTentativas).toBe(5);
    expect(env.loginJanelaMinutos).toBe(5);
    expect(env.sessionExpiraHoras).toBe(12);
    expect(env.recuperacaoExpiraMinutos).toBe(30);
    expect(env.argon2).toEqual({ memoriaKib: 65536, iteracoes: 3, paralelismo: 1 });
    expect(env.cookieSeguro).toBe(false);
  });

  it('recusa subir quando falta variavel obrigatoria', () => {
    const { SESSION_SECRET: _omitido, ...semSegredo } = ambienteValido;

    expect(() => validarAmbiente(semSegredo)).toThrow(AmbienteInvalidoError);
    expect(() => validarAmbiente(semSegredo)).toThrow(/SESSION_SECRET/);
  });

  it('recusa subir se DATABASE_URL vier com residuos_owner', () => {
    expect(() => validarAmbiente({ ...ambienteValido, DATABASE_URL: URL_OWNER })).toThrow(
      /residuos_app/,
    );
  });

  it('recusa subir se DATABASE_URL vier com residuos_platform (BYPASSRLS)', () => {
    expect(() => validarAmbiente({ ...ambienteValido, DATABASE_URL: URL_PLATAFORMA })).toThrow(
      /residuos_platform/,
    );
  });

  it('recusa CORS_ORIGINS com *', () => {
    expect(() => validarAmbiente({ ...ambienteValido, CORS_ORIGINS: '*' })).toThrow(/"\*"/);
  });

  it('recusa origem que nao e URL', () => {
    expect(() => validarAmbiente({ ...ambienteValido, CORS_ORIGINS: 'localhost:3000' })).toThrow(
      /CORS_ORIGINS/,
    );
  });

  it('separa e normaliza as origens, removendo duplicatas e barra final', () => {
    const env = validarAmbiente({
      ...ambienteValido,
      CORS_ORIGINS: 'http://localhost:3000/, https://app.exemplo.com,http://localhost:3000',
    });

    expect(env.corsOrigins).toEqual(['http://localhost:3000', 'https://app.exemplo.com']);
  });

  it('em producao exige cookie Secure e origens https', () => {
    const env = validarAmbiente({
      ...ambienteValido,
      APP_ENV: 'producao',
      CORS_ORIGINS: 'https://app.exemplo.com',
    });
    expect(env.cookieSeguro).toBe(true);

    expect(() =>
      validarAmbiente({
        ...ambienteValido,
        APP_ENV: 'producao',
        CORS_ORIGINS: 'http://app.exemplo.com',
      }),
    ).toThrow(/HTTPS/);
  });

  it('exige segredos de sessao e CSRF diferentes', () => {
    expect(() =>
      validarAmbiente({ ...ambienteValido, CSRF_SECRET: ambienteValido.SESSION_SECRET }),
    ).toThrow(/diferentes/);
  });

  it('recusa variavel numerica fora do intervalo', () => {
    expect(() => validarAmbiente({ ...ambienteValido, PORT: '70000' })).toThrow(/PORT/);
    expect(() => validarAmbiente({ ...ambienteValido, LOGIN_MAX_TENTATIVAS: '0' })).toThrow(
      /LOGIN_MAX_TENTATIVAS/,
    );
  });

  it('aceita APP_PORT como sinonimo de PORT', () => {
    expect(validarAmbiente({ ...ambienteValido, APP_PORT: '4000' }).porta).toBe(4000);
    expect(() => validarAmbiente({ ...ambienteValido, APP_PORT: '0' })).toThrow(/APP_PORT/);
  });

  it('seta o cookie como seguro somente em producao', () => {
    expect(validarAmbiente({ ...ambienteValido, APP_ENV: 'homologacao' }).cookieSeguro).toBe(false);
  });
});
