import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { PrismaClient } from '@prisma/client';
import { withTenant } from '../../src/database/tenant-context';
import {
  gerarProtocolo,
  reiniciarContadoresDeProtocolo,
} from '../../src/modules/requests/solicitacoes.rules';

/**
 * Protocolo da solicitacao: semente do banco na primeira emissao da
 * competencia (E1).
 *
 * O contador do processo (`SEQUENCIAS`) e rapido, mas reiniciar o processo o
 * zera e a primeira emissao repetiria `SOL-AAAAMM-000001` — `UNIQUE
 * (tenant_id, protocolo)` e 500 para o cidadao. Aqui se prova, com banco real,
 * que a primeira emissao parte do maior numero JA EMITIDO daquele tenant.
 */
const MIGRACOES = resolve(__dirname, '../../../../../banco_de_dados/database/prisma/migrations');

/**
 * O banco de teste foi migrado com o `migration.sql` desta etapa (somente
 * leitura). Comparar com o arquivo impede o teste de medir outro schema.
 */
function policiesDoRepositorio(dono: PrismaClient): Promise<string> {
  const rls = readFileSync(join(MIGRACOES, '20260101000001_rls', 'migration.sql'), 'utf8');
  expect(rls).toContain('solicitacao_tenant_isolation');
  return dono
    .$queryRawUnsafe<{ polname: string }[]>(
      `SELECT polname FROM pg_policy WHERE polrelid = '"solicitacao"'::regclass`,
    )
    .then((linhas) => linhas.map((linha) => linha.polname).join(','));
}

describe('semente do protocolo no banco (integracao)', () => {
  let runtime: PrismaClient;
  let dono: PrismaClient;
  const competencia = '202612';
  const dataDaCompetencia = new Date(2026, 11, 16, 12);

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

  interface Cenario {
    tenantId: string;
    cidadaoId: string;
  }

  /** Organizacao ATIVA + cidadao + bairro/endereco, e `n` solicitacoes ja commitadas. */
  async function semear(numerosGravados: readonly number[]): Promise<Cenario> {
    await dono.$executeRawUnsafe(
      'TRUNCATE TABLE "bairro", "auditoria", "membro_organizacao", "organizacao", "municipio", "usuario", "solicitacao", "historico_solicitacao", "endereco_atendimento" RESTART IDENTITY CASCADE',
    );
    const sufixo = Math.random().toString(36).slice(2, 8);
    const municipio = await dono.municipio.create({
      data: {
        codigoIbge: String(1000000 + Math.floor(Math.random() * 8999999)),
        nome: 'M',
        uf: 'PA',
      },
      select: { id: true },
    });
    const organizacao = await dono.organizacao.create({
      data: {
        municipioId: municipio.id,
        nome: 'Prefeitura Semente',
        cnpj: String(Date.now()).padStart(14, '0').slice(-14),
        slug: `semente-${sufixo}`,
        status: 'ATIVA',
      },
      select: { id: true },
    });
    const cidadao = await dono.usuario.create({
      data: { nome: 'Cidadao', email: `cidadao-${sufixo}@exemplo.com`, senhaHash: 'x' },
      select: { id: true },
    });
    const bairro = await dono.bairro.create({
      data: { tenantId: organizacao.id, municipioId: municipio.id, nome: 'Centro' },
      select: { id: true },
    });
    const endereco = await dono.enderecoAtendimento.create({
      data: { tenantId: organizacao.id, bairroId: bairro.id, logradouro: 'Rua', numero: '1' },
      select: { id: true },
    });
    for (const numero of numerosGravados) {
      await dono.solicitacao.create({
        data: {
          tenantId: organizacao.id,
          cidadaoId: cidadao.id,
          bairroId: bairro.id,
          enderecoId: endereco.id,
          protocolo: `SOL-${competencia}-${String(numero).padStart(6, '0')}`,
          descricao: 'solicitacao semeada',
          status: 'PENDENTE',
        },
      });
    }
    return { tenantId: organizacao.id, cidadaoId: cidadao.id };
  }

  /** Emite como o servico emite: dentro de `withTenant`, no tenant do cenario. */
  function emitir(cenario: Cenario): Promise<string> {
    return withTenant(
      runtime,
      { tenantId: cenario.tenantId, userId: cenario.cidadaoId, scope: 'citizen' },
      (tx) => gerarProtocolo(tx, cenario.tenantId, dataDaCompetencia),
    );
  }

  it('o banco de teste tem a policy de solicitacao do repositorio (senao mediria outro schema)', async () => {
    await expect(policiesDoRepositorio(dono)).resolves.toContain('solicitacao_tenant_isolation');
  });

  it('apos restart (contador zerado), o proximo protocolo parte de MAX+1 do banco', async () => {
    const cenario = await semear([1, 2, 3]);

    // Restart: e o mesmo que um processo novo subir sem nenhum contador.
    reiniciarContadoresDeProtocolo();

    // Prova negativa do pedido: banco com ...000003 -> proximo e ...000004.
    await expect(emitir(cenario)).resolves.toBe(`SOL-${competencia}-000004`);
  });

  it('a semente e a maior daquele tenant, mesmo com buracos e com outro tenant no mesmo mes', async () => {
    const cenario = await semear([7, 9]);
    // Outro tenant com numero MAIOR: nao pode contaminar a semente do primeiro.
    const municipio = await dono.municipio.findFirstOrThrow({ select: { id: true } });
    const outro = await dono.organizacao.create({
      data: {
        municipioId: municipio.id,
        nome: 'Prefeitura Vizinha',
        cnpj: '99999999000199',
        slug: 'vizinha-semente',
        status: 'ATIVA',
      },
      select: { id: true },
    });
    const cidadao = await dono.usuario.findFirstOrThrow({ select: { id: true } });
    const municipioDoOutro = await dono.municipio.findFirstOrThrow({ select: { id: true } });
    const bairroDoOutro = await dono.bairro.create({
      data: { tenantId: outro.id, municipioId: municipioDoOutro.id, nome: 'Vizinhanca' },
      select: { id: true },
    });
    const enderecoDoOutro = await dono.enderecoAtendimento.create({
      data: { tenantId: outro.id, bairroId: bairroDoOutro.id, logradouro: 'Rua B', numero: '2' },
      select: { id: true },
    });
    await dono.solicitacao.create({
      data: {
        tenantId: outro.id,
        cidadaoId: cidadao.id,
        bairroId: bairroDoOutro.id,
        enderecoId: enderecoDoOutro.id,
        protocolo: `SOL-${competencia}-000550`,
        descricao: 'solicitacao do vizinho',
        status: 'PENDENTE',
      },
    });

    reiniciarContadoresDeProtocolo();

    await expect(emitir(cenario)).resolves.toBe(`SOL-${competencia}-000010`);
    // Entre chamadas vale o contador do processo (rapido, sem ler o banco).
    await expect(emitir(cenario)).resolves.toBe(`SOL-${competencia}-000011`);
  });

  it('sem nenhuma solicitacao na competencia, a semente e zero (000001)', async () => {
    const cenario = await semear([]);
    reiniciarContadoresDeProtocolo();

    await expect(emitir(cenario)).resolves.toBe(`SOL-${competencia}-000001`);
  });
});
