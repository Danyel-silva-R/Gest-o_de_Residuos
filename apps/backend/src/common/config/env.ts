/**
 * Validacao do ambiente na subida (ARQUITETURA_CODIGO §3).
 *
 * Regra dura: o runtime (`DATABASE_URL`) nunca conecta como `residuos_owner`
 * nem como `residuos_platform` (BYPASSRLS). Se a URL vier com outro papel, a
 * API se recusa a subir. Nenhum modulo le `process.env` direto: use `env`.
 */
import { z } from 'zod';

export const PAPEL_RUNTIME_OBRIGATORIO = 'residuos_app';

export class AmbienteInvalidoError extends Error {
  readonly problemas: string[];

  constructor(problemas: string[]) {
    super(`Ambiente invalido: ${problemas.join(' | ')}`);
    this.name = 'AmbienteInvalidoError';
    this.problemas = problemas;
  }
}

export interface ConfiguracaoAmbiente {
  appEnv: 'dev' | 'teste' | 'homologacao' | 'producao';
  porta: number;
  corsOrigins: string[];
  databaseUrl: string;
  migrationDatabaseUrl: string;
  platformDatabaseUrl: string;
  sessionSecret: string;
  sessionExpiraHoras: number;
  csrfSecret: string;
  loginMaxTentativas: number;
  loginJanelaMinutos: number;
  recuperacaoExpiraMinutos: number;
  argon2: { memoriaKib: number; iteracoes: number; paralelismo: number };
  logLevel: 'debug' | 'info' | 'warn' | 'error';
  workerAtivo: boolean;
  /** `true` em producao: cookie de sessao e CSRF com Secure. */
  cookieSeguro: boolean;
}

/** Nome do papel do PostgreSQL a partir da URL (primeiro componente). */
export function usuarioDaUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!['postgres:', 'postgresql:'].includes(parsed.protocol)) {
      return null;
    }
    return decodeURIComponent(parsed.username) || null;
  } catch {
    return null;
  }
}

const urlPostgres = z
  .string()
  .min(1)
  .refine((valor) => usuarioDaUrl(valor) !== null, {
    message: 'precisa ser uma URL postgresql:// com usuario',
  });

const inteiro = (minimo: number, maximo: number, padrao: number) =>
  z
    .string()
    .optional()
    .transform((valor) => (valor === undefined || valor.trim() === '' ? padrao : Number(valor)))
    .refine((valor) => Number.isInteger(valor) && valor >= minimo && valor <= maximo, {
      message: `precisa ser um inteiro entre ${minimo} e ${maximo}`,
    });

const textoObrigatorio = (minimo = 1) => z.string().trim().min(minimo);

/** `APP_PORT` e aceito como sinonimo de `PORT` (compatibilidade do deploy). */
function numeroForaDoIntervalo(valor: string | undefined): boolean {
  if (valor === undefined || valor.trim() === '') {
    return false;
  }
  const numero = Number(valor);
  return !Number.isInteger(numero) || numero < 1 || numero > 65535;
}

const schema = z.object({
  APP_ENV: z.enum(['dev', 'teste', 'homologacao', 'producao']).default('dev'),
  PORT: inteiro(1, 65535, 3001),
  APP_PORT: z.string().optional(),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  DATABASE_URL: urlPostgres,
  MIGRATION_DATABASE_URL: urlPostgres,
  PLATFORM_DATABASE_URL: urlPostgres,
  SESSION_SECRET: textoObrigatorio(16),
  CSRF_SECRET: textoObrigatorio(16),
  SESSAO_EXPIRA_HORAS: inteiro(1, 720, 12),
  LOGIN_MAX_TENTATIVAS: inteiro(1, 100, 5),
  LOGIN_JANELA_MINUTOS: inteiro(1, 1440, 5),
  RECUPERACAO_EXPIRA_MINUTOS: inteiro(1, 1440, 30),
  ARGON2_MEMORIA_KIB: inteiro(8192, 4 * 1024 * 1024, 65536),
  ARGON2_ITERACOES: inteiro(1, 20, 3),
  ARGON2_PARALELISMO: inteiro(1, 16, 1),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  WORKER_ATIVO: z
    .enum(['true', 'false'])
    .default('true')
    .transform((valor) => valor === 'true'),
});

function listaDeOrigens(valor: string): { origens: string[]; problemas: string[] } {
  const problemas: string[] = [];
  const origens = valor
    .split(',')
    .map((origem) => origem.trim().replace(/\/$/, ''))
    .filter((origem) => origem.length > 0);

  if (origens.length === 0) {
    problemas.push('CORS_ORIGINS precisa listar pelo menos uma origem explicita');
  }
  for (const origem of origens) {
    if (origem === '*') {
      problemas.push('CORS_ORIGINS nao pode ser "*": liste as origens do front-end');
      continue;
    }
    try {
      const parsed = new URL(origem);
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        problemas.push(`CORS_ORIGINS invalida (so http/https): ${origem}`);
      }
    } catch {
      problemas.push(`CORS_ORIGINS invalida (nao e URL): ${origem}`);
    }
  }
  return { origens: [...new Set(origens)], problemas };
}

/**
 * Valida as variaveis e devolve a configuracao tipada. Nunca faz fallback para
 * tenant, banco ou papel "de emergencia": ou esta certo, ou levanta erro.
 */
export function validarAmbiente(entrada: NodeJS.ProcessEnv): ConfiguracaoAmbiente {
  const resultado = schema.safeParse(entrada);
  const problemas: string[] = [];

  if (!resultado.success) {
    for (const problema of resultado.error.issues) {
      const campo = problema.path.join('.') || 'ambiente';
      problemas.push(`${campo}: ${problema.message}`);
    }
    throw new AmbienteInvalidoError(problemas);
  }

  const dados = resultado.data;

  const papelRuntime = usuarioDaUrl(dados.DATABASE_URL);
  if (papelRuntime !== PAPEL_RUNTIME_OBRIGATORIO) {
    problemas.push(
      `DATABASE_URL precisa usar o papel ${PAPEL_RUNTIME_OBRIGATORIO} (RLS ativa); ` +
        `recebido "${papelRuntime ?? 'sem usuario'}". O runtime nunca conecta como residuos_owner ` +
        'nem como residuos_platform (BYPASSRLS)',
    );
  }
  if (usuarioDaUrl(dados.MIGRATION_DATABASE_URL) === PAPEL_RUNTIME_OBRIGATORIO) {
    problemas.push('MIGRATION_DATABASE_URL e do papel dono (residuos_owner), nunca o de runtime');
  }
  if (usuarioDaUrl(dados.PLATFORM_DATABASE_URL) === PAPEL_RUNTIME_OBRIGATORIO) {
    problemas.push('PLATFORM_DATABASE_URL e do papel residuos_platform, nunca o de runtime');
  }
  if (dados.SESSION_SECRET === dados.CSRF_SECRET) {
    problemas.push('SESSION_SECRET e CSRF_SECRET precisam ser diferentes');
  }

  const { origens, problemas: problemasCors } = listaDeOrigens(dados.CORS_ORIGINS);
  problemas.push(...problemasCors);
  if (dados.APP_ENV === 'producao' && origens.some((origem) => origem.startsWith('http://'))) {
    problemas.push('APP_ENV=producao exige origens HTTPS em CORS_ORIGINS');
  }

  if (numeroForaDoIntervalo(dados.APP_PORT)) {
    problemas.push('APP_PORT precisa ser um inteiro entre 1 e 65535');
  }

  if (problemas.length > 0) {
    throw new AmbienteInvalidoError(problemas);
  }

  return {
    appEnv: dados.APP_ENV,
    porta: dados.APP_PORT ? Number(dados.APP_PORT) : dados.PORT,
    corsOrigins: origens,
    databaseUrl: dados.DATABASE_URL,
    migrationDatabaseUrl: dados.MIGRATION_DATABASE_URL,
    platformDatabaseUrl: dados.PLATFORM_DATABASE_URL,
    sessionSecret: dados.SESSION_SECRET,
    sessionExpiraHoras: dados.SESSAO_EXPIRA_HORAS,
    csrfSecret: dados.CSRF_SECRET,
    loginMaxTentativas: dados.LOGIN_MAX_TENTATIVAS,
    loginJanelaMinutos: dados.LOGIN_JANELA_MINUTOS,
    recuperacaoExpiraMinutos: dados.RECUPERACAO_EXPIRA_MINUTOS,
    argon2: {
      memoriaKib: dados.ARGON2_MEMORIA_KIB,
      iteracoes: dados.ARGON2_ITERACOES,
      paralelismo: dados.ARGON2_PARALELISMO,
    },
    logLevel: dados.LOG_LEVEL,
    workerAtivo: dados.WORKER_ATIVO,
    cookieSeguro: dados.APP_ENV === 'producao',
  };
}
