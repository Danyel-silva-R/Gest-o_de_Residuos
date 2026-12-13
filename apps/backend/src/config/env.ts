import { z } from 'zod';

/**
 * Unico lugar do codigo que le process.env.
 * Falha rapido no boot se uma variavel obrigatoria estiver ausente ou invalida.
 */
const esquemaEnv = z.object({
  APP_ENV: z
    .enum(['desenvolvimento', 'teste', 'homologacao', 'producao'])
    .default('desenvolvimento'),
  APP_PORT: z.coerce.number().int().positive().default(3001),
  DATABASE_URL: z
    .string()
    .min(1)
    .default('postgresql://residuos:residuos@127.0.0.1:5432/residuos_dev'),
  SESSAO_SEGREDO: z.string().min(8).default('desenvolvimento-somente'),
  SESSAO_EXPIRA_HORAS: z.coerce.number().int().positive().default(12),
  CSRF_SEGREDO: z.string().min(8).default('desenvolvimento-somente'),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  LOGIN_MAX_TENTATIVAS: z.coerce.number().int().positive().default(5),
  LOGIN_JANELA_MINUTOS: z.coerce.number().int().positive().default(5),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  RECUPERACAO_EXPIRA_MINUTOS: z.coerce.number().int().positive().default(30),
  ARGON2_MEMORIA_KIB: z.coerce.number().int().min(8192).default(65536),
  ARGON2_ITERACOES: z.coerce.number().int().min(1).default(3),
  ARGON2_PARALELISMO: z.coerce.number().int().min(1).default(1),
});

export interface Ambiente {
  appEnv: 'desenvolvimento' | 'teste' | 'homologacao' | 'producao';
  producao: boolean;
  porta: number;
  databaseUrl: string;
  sessaoSegredo: string;
  sessaoExpiraHoras: number;
  csrfSegredo: string;
  corsOrigins: string[];
  loginMaxTentativas: number;
  loginJanelaMinutos: number;
  logLevel: 'fatal' | 'error' | 'warn' | 'info' | 'debug' | 'trace';
  recuperacaoExpiraMinutos: number;
  argon2: { memoriaKib: number; iteracoes: number; paralelismo: number };
}

let cache: Ambiente | null = null;

export function carregarEnv(fonte: NodeJS.ProcessEnv = process.env): Ambiente {
  const bruto = esquemaEnv.safeParse(fonte);
  if (!bruto.success) {
    const detalhes = bruto.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Ambiente invalido: ${detalhes}`);
  }
  const v = bruto.data;
  const producao = v.APP_ENV === 'producao';
  const corsOrigins = v.CORS_ORIGINS.split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  if (producao && corsOrigins.includes('*')) {
    throw new Error('CORS_ORIGINS nao pode ser "*" em producao');
  }
  if (producao) {
    for (const nome of ['SESSAO_SEGREDO', 'CSRF_SEGREDO'] as const) {
      if (v[nome] === 'desenvolvimento-somente') {
        throw new Error(`${nome} precisa de valor proprio em producao`);
      }
    }
  }

  return {
    appEnv: v.APP_ENV,
    producao,
    porta: v.APP_PORT,
    databaseUrl: v.DATABASE_URL,
    sessaoSegredo: v.SESSAO_SEGREDO,
    sessaoExpiraHoras: v.SESSAO_EXPIRA_HORAS,
    csrfSegredo: v.CSRF_SEGREDO,
    corsOrigins,
    loginMaxTentativas: v.LOGIN_MAX_TENTATIVAS,
    loginJanelaMinutos: v.LOGIN_JANELA_MINUTOS,
    logLevel: v.LOG_LEVEL,
    recuperacaoExpiraMinutos: v.RECUPERACAO_EXPIRA_MINUTOS,
    argon2: {
      memoriaKib: v.ARGON2_MEMORIA_KIB,
      iteracoes: v.ARGON2_ITERACOES,
      paralelismo: v.ARGON2_PARALELISMO,
    },
  };
}

export function env(): Ambiente {
  if (!cache) {
    cache = carregarEnv();
  }
  return cache;
}

/** Util para testes: esquece o ambiente carregado. */
export function esquecerEnv(): void {
  cache = null;
}
