import { PrismaClient } from '@prisma/client';
import { withPublicScope, withTenant } from '../../src/database/tenant-context';

/**
 * Primeiro teste de integracao da etapa 01 (RF01).
 *
 * Sem `app.tenant_id` nenhuma linha municipal e lida/escrita: fail-closed pela
 * RLS, sem tenant padrao. A fixture usa o papel dono SOMENTE para semear; a
 * leitura exercitada aqui e a do runtime (`residuos_app`, RLS ativa).
 */
describe('RLS fail-closed (integracao)', () => {
  let runtime: PrismaClient;
  let dono: PrismaClient;
  const tenantId = '00000000-0000-4000-8000-00000000a101';
  const outroTenantId = '00000000-0000-4000-8000-00000000b202';
  const municipioIdSemeado = '00000000-0000-4000-8000-00000000c303';

  beforeAll(async () => {
    const urlRuntime = process.env.TEST_DATABASE_URL;
    const urlDono = process.env.TEST_MIGRATION_DATABASE_URL;
    if (!urlRuntime || !urlDono) {
      // Nunca `skip`: sem banco de teste o portao fica vermelho de proposito.
      throw new Error('TEST_DATABASE_URL e TEST_MIGRATION_DATABASE_URL sao obrigatorios');
    }
    runtime = new PrismaClient({ datasources: { db: { url: urlRuntime } }, log: ['error'] });
    dono = new PrismaClient({ datasources: { db: { url: urlDono } }, log: ['error'] });
    await runtime.$connect();
    await dono.$connect();
  });

  afterAll(async () => {
    await runtime.$disconnect();
    await dono.$disconnect();
  });

  beforeEach(async () => {
    await dono.$executeRawUnsafe(
      'TRUNCATE TABLE "bairro", "auditoria", "membro_organizacao", "organizacao", "municipio", "usuario" RESTART IDENTITY CASCADE',
    );
    const municipio = await dono.municipio.create({
      data: { codigoIbge: '1501402', nome: 'Belem', uf: 'PA' },
      select: { id: true },
    });
    await dono.organizacao.create({
      data: {
        id: tenantId,
        municipioId: municipio.id,
        nome: 'Prefeitura A',
        cnpj: '11111111111111',
        slug: 'prefeitura-a',
        status: 'ATIVA',
      },
    });
    await dono.organizacao.create({
      data: {
        id: outroTenantId,
        municipioId: municipio.id,
        nome: 'Prefeitura B',
        cnpj: '22222222222222',
        slug: 'prefeitura-b',
        status: 'ATIVA',
      },
    });
    await dono.bairro.create({
      data: { tenantId, municipioId: municipio.id, nome: 'Centro' },
    });
    await dono.bairro.create({
      data: { tenantId: outroTenantId, municipioId: municipio.id, nome: 'Umarizal' },
    });
  });

  it('sem app.tenant_id a consulta municipal devolve 0 linhas', async () => {
    // Conexao crua do runtime, sem `set_config`: e o caso fail-closed.
    const cru = await runtime.$queryRaw<
      { total: bigint }[]
    >`SELECT count(*) AS total FROM "bairro"`;
    expect(Number(cru[0]?.total ?? -1)).toBe(0);

    // Nem com where explicito de um tenant qualquer.
    const filtrado = await runtime.bairro.findMany({ where: { tenantId } });
    expect(filtrado).toHaveLength(0);
  });

  it('com withTenant le somente as linhas do tenant do contexto', async () => {
    const doTenantA = await withTenant(runtime, { tenantId, scope: 'staff' }, (tx) =>
      tx.bairro.findMany({ select: { nome: true, tenantId: true } }),
    );
    expect(doTenantA).toEqual([{ nome: 'Centro', tenantId }]);

    const doTenantB = await withTenant(runtime, { tenantId: outroTenantId, scope: 'staff' }, (tx) =>
      tx.bairro.findMany({ select: { nome: true } }),
    );
    expect(doTenantB).toEqual([{ nome: 'Umarizal' }]);
  });

  it('escopo staff nao vaza para as linhas de outro tenant (WHERE mentindo)', async () => {
    const cruzado = await withTenant(runtime, { tenantId, scope: 'staff' }, (tx) =>
      tx.bairro.findMany({ where: { tenantId: outroTenantId } }),
    );
    expect(cruzado).toHaveLength(0);
  });

  it('escopo public le bairros ATIVOS de qualquer tenant, mas nunca escreve', async () => {
    const publico = await withPublicScope(runtime, (tx) =>
      tx.bairro.findMany({ select: { nome: true } }),
    );
    expect(publico.map((bairro) => bairro.nome).sort()).toEqual(['Centro', 'Umarizal']);

    // `WITH CHECK` da policy barra escrita no escopo public.
    await expect(
      withPublicScope(runtime, (tx) =>
        tx.bairro.create({
          data: { tenantId, municipioId: municipioIdSemeado, nome: 'Invasao' },
        }),
      ),
    ).rejects.toThrow();
    const total = await dono.bairro.count();
    expect(total).toBe(2);
  });

  it('escopo public le apenas organizacoes ATIVA, sem tenant', async () => {
    const publicas = await withPublicScope(runtime, (tx) =>
      tx.organizacao.findMany({ select: { slug: true } }),
    );
    expect(publicas.map((org) => org.slug).sort()).toEqual(['prefeitura-a', 'prefeitura-b']);
  });

  it('escopo staff nao le bairro de outro tenant (isolamento exposto na API)', async () => {
    const doTenantA = await withTenant(runtime, { tenantId, scope: 'staff' }, (tx) =>
      tx.bairro.findMany({ where: { tenantId: outroTenantId } }),
    );
    expect(doTenantA).toHaveLength(0);

    // A policy de `organizacao` libera linhas ATIVA em qualquer escopo (por
    // desenho: cadastro publico), por isso o filtro por tenant na API e
    // EXPLICITO (`where id = ctx.tenantId`), nunca delegado a RLS —
    // coberto em test/isolamento.e2e-spec.ts.
    const todasAtivas = await withTenant(runtime, { tenantId, scope: 'staff' }, (tx) =>
      tx.organizacao.findMany({ select: { id: true } }),
    );
    expect(todasAtivas.length).toBe(2);
  });
});
