/**
 * Contexto de tenant para o PostgreSQL (RLS).
 *
 * Toda leitura/escrita operacional deve ocorrer dentro de `withTenant`, que
 * abre uma transação e define o contexto transacional consumido pelas
 * políticas de RLS:
 *
 *   SET LOCAL app.tenant_id = '<uuid>'  -- tenant ativo (organização/prefeitura)
 *   SET LOCAL app.user_id   = '<uuid>'  -- usuário autenticado
 *   SET LOCAL app.scope     = 'staff' | 'citizen' | 'public'
 *
 * Sem `app.tenant_id` as políticas falham de forma fechada: nenhuma linha
 * municipal é lida ou escrita (não existe tenant padrão nem fallback).
 *
 * Referência: Especificação de Back-end §3 (isolamento por tenant_id) e §4.
 */
import { Prisma, PrismaClient } from '@prisma/client';

export type TenantScope = 'staff' | 'citizen' | 'public';

export interface TenantContext {
  /** Organização (prefeitura) ativa. `null` apenas para escopo público. */
  tenantId?: string | null;
  /** Usuário autenticado. */
  userId?: string | null;
  /** 'staff' = servidor municipal; 'citizen' = citizen owns rows; 'public' = consultation. */
  scope: TenantScope;
}

type Tx = Prisma.TransactionClient;

/**
 * Executa `fn` em uma transação com o contexto de tenant aplicado.
 */
export async function withTenant<T>(
  prisma: PrismaClient,
  ctx: TenantContext,
  fn: (tx: Tx) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.tenant_id', ${ctx.tenantId ?? ''}, true)`;
    await tx.$executeRaw`SELECT set_config('app.user_id', ${ctx.userId ?? ''}, true)`;
    await tx.$executeRaw`SELECT set_config('app.scope', ${ctx.scope}, true)`;
    return fn(tx);
  });
}

/**
 * Versão para o escopo público (GET /organizations/public, cronogramas
 * publicados): sem tenant, apenas linhas publicadas/ativas.
 */
export function withPublicScope<T>(prisma: PrismaClient, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return withTenant(prisma, { scope: 'public' }, fn);
}

/**
 * Bloqueio de linha para operações concorrentes de alocação (RN04).
 * Usar dentro de `withTenant` para serializar a reserva de um contêiner.
 */
export async function lockContainer(tx: Tx, tenantId: string, containerId: string): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`${tenantId}:${containerId}`}, 0))`;
}

/**
 * Bloqueio consultivo da transação para um recurso qualquer do tenant (por
 * exemplo, a sequência do protocolo por competência). Chave PRÓPRIA, distinta
 * da de `lockContainer`: serializa sem disputar com a alocação de contêiner.
 */
export async function lockRecurso(tx: Tx, tenantId: string, recurso: string): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`${recurso}:${tenantId}`}, 0))`;
}
