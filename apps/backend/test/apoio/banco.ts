/**
 * Fixtures dos testes e2e com Postgres real.
 *
 * A costura admin usa `TEST_MIGRATION_DATABASE_URL` (papel dono, superuser na
 * base local) SOMENTE para criar/limpar dados. A API sob teste continua
 * conectada como `residuos_app`, com RLS ativa.
 */
import type { INestApplication } from '@nestjs/common';
import argon2 from 'argon2';
import { PrismaClient } from '@prisma/client';
import {
  ARMAZEM_DE_RECUPERACAO,
  ARMAZEM_DE_SESSAO,
  ARMAZEM_DE_TENTATIVAS,
} from '../../src/modules/auth/estado';

let admin: PrismaClient | null = null;

export function bancoAdmin(): PrismaClient {
  const url = process.env.TEST_MIGRATION_DATABASE_URL;
  if (!url) {
    throw new Error('TEST_MIGRATION_DATABASE_URL ausente: fixtures e2e precisam do papel dono');
  }
  admin ??= new PrismaClient({ datasources: { db: { url } }, log: ['error'] });
  return admin;
}

export async function fecharBancoAdmin(): Promise<void> {
  await admin?.$disconnect();
  admin = null;
}

/** Limpa tudo que os testes criam (ordem respeita as FKs). */
export async function limparBanco(): Promise<void> {
  const db = bancoAdmin();
  await db.$executeRawUnsafe(
    'TRUNCATE TABLE "bairro", "auditoria", "membro_organizacao", "organizacao", "municipio", "usuario" RESTART IDENTITY CASCADE',
  );
}

/**
 * Zera os armazens em memoria (sessao, tentativas, recuperacao) possuidos pela
 * aplicacao de teste: cada suíte e um processo, mas o store compartilhado
 * dentro da suíte não pode carregar sessao de um teste para o outro.
 */
export async function limparArmazens(app: INestApplication): Promise<void> {
  const alvos = [ARMAZEM_DE_SESSAO, ARMAZEM_DE_TENTATIVAS, ARMAZEM_DE_RECUPERACAO];
  for (const token of alvos) {
    const armazem = app.get<{ limparTudo?: () => Promise<void> }>(token, { strict: false });
    if (armazem?.limparTudo) {
      await armazem.limparTudo();
    }
  }
}

export interface OrganizacaoDeTeste {
  id: string;
  nome: string;
  slug: string;
}

export async function criarOrganizacao(
  opcoes: { nome?: string; slug?: string; status?: 'ATIVA' | 'INATIVA' | 'SUSPENSA' } = {},
): Promise<OrganizacaoDeTeste> {
  const db = bancoAdmin();
  const sufixo = Math.random().toString(36).slice(2, 8);
  const municipio = await db.municipio.create({
    data: {
      codigoIbge: String(1000000 + Math.floor(Math.random() * 8999999)).slice(0, 7),
      nome: `Municipio ${sufixo}`,
      uf: 'PA',
    },
    select: { id: true },
  });
  const organizacao = await db.organizacao.create({
    data: {
      municipioId: municipio.id,
      nome: opcoes.nome ?? `Prefeitura ${sufixo}`,
      cnpj: String(Math.floor(Math.random() * 1e14)).padStart(14, '0'),
      slug: opcoes.slug ?? `prefeitura-${sufixo}`,
      status: opcoes.status ?? 'ATIVA',
    },
    select: { id: true, nome: true, slug: true },
  });
  return organizacao;
}

export interface UsuarioDeTeste {
  id: string;
  email: string;
  senha: string;
}

export async function criarUsuario(
  opcoes: { email?: string; senha?: string; nome?: string } = {},
): Promise<UsuarioDeTeste> {
  const db = bancoAdmin();
  const sufixo = Math.random().toString(36).slice(2, 8);
  const email = opcoes.email ?? `usuario-${sufixo}@exemplo.com`;
  const senha = opcoes.senha ?? 'Senha@123';
  const usuario = await db.usuario.create({
    data: {
      nome: opcoes.nome ?? `Usuario ${sufixo}`,
      email,
      senhaHash: await argon2.hash(senha, { type: argon2.argon2id }),
    },
    select: { id: true },
  });
  return { id: usuario.id, email, senha };
}

export async function vincular(
  tenantId: string,
  usuarioId: string,
  papel:
    | 'RECEPIONISTA'
    | 'OPERADOR'
    | 'SECRETARIO'
    | 'ADMINISTRADOR_MUNICIPAL' = 'ADMINISTRADOR_MUNICIPAL',
  status: 'ATIVO' | 'CONVIDADO' | 'SUSPENSO' = 'ATIVO',
): Promise<void> {
  const db = bancoAdmin();
  await db.membroOrganizacao.create({
    data: { tenantId, usuarioId, papel, status, aceitouEm: new Date() },
  });
}

/** Hash Argon2id para fixtures que precisam conferir o formato no banco. */
export async function hashDeSenha(senha: string): Promise<string> {
  return argon2.hash(senha, { type: argon2.argon2id });
}
