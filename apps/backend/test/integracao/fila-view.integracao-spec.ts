import { PrismaClient } from '@prisma/client';

/**
 * D14 (em investigacao) — a `vw_fila_fifo` e deterministica?
 *
 * Sintoma que motivou a sonda: no e2e de decisao, dois pedidos com
 * `data_recebimento` distintas (06:00 e 07:00) apareciam na view na ordem
 * CONTRARIA as datas em algumas execucoes e na ordem certa em outras, com os
 * mesmos valores relidos pelo Prisma.
 *
 * A sonda insere pela tabela (SQL, papel dono, sem RLS) e le a fila cinco vezes
 * seguidas, comparando a ordem inteira — ids E timestamps. Ela cobre os dois
 * desenhos que importam aqui, sem criar view: a propria `vw_fila_fifo` e o
 * mesmo `ORDER BY (data_recebimento, solicitacao_id)` executado sobre a tabela
 * base (que e o que uma view com `lag()`/`row_number()` por cima devolveria na
 * ordem).
 */
describe('vw_fila_fifo deterministica (integracao)', () => {
  let dono: PrismaClient;
  let bairroId = '';
  const tenantId = '00000000-0000-4000-8000-00000000d101';

  beforeAll(async () => {
    const urlDono = process.env.TEST_MIGRATION_DATABASE_URL;
    if (!urlDono) {
      throw new Error('TEST_MIGRATION_DATABASE_URL e obrigatorio');
    }
    dono = new PrismaClient({ datasources: { db: { url: urlDono } }, log: ['error'] });
    await dono.$connect();
  });

  afterAll(async () => {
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
        nome: 'Prefeitura FIFO',
        cnpj: '33333333333333',
        slug: 'prefeitura-fifo',
        status: 'ATIVA',
      },
    });
    const bairro = await dono.bairro.create({
      data: { tenantId, municipioId: municipio.id, nome: 'Centro' },
      select: { id: true },
    });
    bairroId = bairro.id;
  });

  /** Semeia os pedidos por SQL: nenhum DEFAULT do Prisma participa da ordem. */
  async function semear(datas: string[]): Promise<string[]> {
    const usuario = await dono.usuario.create({
      data: { nome: 'Cidadao Sonda', email: `cidadao-${Date.now()}@exemplo.com`, senhaHash: 'x' },
      select: { id: true },
    });
    const endereco = await dono.enderecoAtendimento.create({
      data: { tenantId, bairroId, logradouro: 'Rua das Flores', numero: '120' },
      select: { id: true },
    });
    const ids: string[] = [];
    for (const [indice, data] of datas.entries()) {
      const inseridas = await dono.$queryRaw<{ id: string }[]>`
        INSERT INTO "solicitacao"
          ("tenant_id", "protocolo", "cidadao_id", "bairro_id", "endereco_id",
           "descricao", "status", "data_recebimento")
        VALUES (${tenantId}::uuid, ${`SOL-SONDA-${indice}`}, ${usuario.id}::uuid,
                ${bairroId}::uuid, ${endereco.id}::uuid,
                'Pedido da sonda de determinismo.', 'EM_FILA'::"SolicitacaoStatus",
                ${data}::timestamptz)
        RETURNING "id"::text AS id`;
      const solicitacao = inseridas[0];
      if (!solicitacao) {
        throw new Error('INSERT da sonda nao devolveu id');
      }
      await dono.$executeRaw`
        INSERT INTO "fila_atendimento" ("tenant_id", "solicitacao_id", "posicao", "situacao")
        VALUES (${tenantId}::uuid, ${solicitacao.id}::uuid, 0, 'AGUARDANDO')`;
      ids.push(solicitacao.id);
    }
    return ids;
  }

  type Leitura = { solicitacao_id: string; data: string; posicao: number };

  /** A `vw_fila_fifo`, na ordem que ela mesma calcula. */
  const pelaView = async () =>
    dono.$queryRaw<Leitura[]>`
      SELECT v.solicitacao_id, to_char(v.data_recebimento, 'YYYY-MM-DD HH24:MI:SS.MS') AS data,
             v.posicao_fifo::int AS posicao
        FROM "vw_fila_fifo" v
       WHERE v.tenant_id = ${tenantId}::uuid
       ORDER BY v.posicao_fifo`;

  /**
   * A mesma ordenacao da view (`data_recebimento`, `solicitacao_id`) feita
   * sobre a tabela base: o que uma view por cima de `lag()`/`row_number()`
   * devolveria, na ordem em que ela numera.
   */
  const pelaTabela = async () =>
    dono.$queryRaw<Leitura[]>`
      SELECT f.solicitacao_id, to_char(s.data_recebimento, 'YYYY-MM-DD HH24:MI:SS.MS') AS data,
             row_number() OVER (
               PARTITION BY f.tenant_id ORDER BY s.data_recebimento, f.solicitacao_id
             )::int AS posicao
        FROM "fila_atendimento" f
        JOIN "solicitacao" s
          ON s.tenant_id = f.tenant_id AND s.id = f.solicitacao_id
       WHERE f.tenant_id = ${tenantId}::uuid AND f.situacao = 'AGUARDANDO'
       ORDER BY s.data_recebimento, f.solicitacao_id`;

  /** Cinco leituras seguidas: a ordem tem de ser a mesma nas cinco. */
  async function cinco(leitor: () => Promise<Leitura[]>): Promise<Leitura[][]> {
    const leituras: Leitura[][] = [];
    for (let leitura = 0; leitura < 5; leitura += 1) {
      leituras.push(await leitor());
    }
    return leituras;
  }

  it('datas distintas (06:00 e 07:00): as 5 leituras devolvem a mesma ordem', async () => {
    const ordemEsperada = await semear(['2026-12-16T06:00:00.000Z', '2026-12-16T07:00:00.000Z']);

    for (const leitor of [pelaView, pelaTabela]) {
      const leituras = await cinco(leitor);
      // (a) As cinco leituras sao identicas — ordem de ids E timestamps.
      for (const leitura of leituras) {
        expect(leitura).toEqual(leituras[0]);
      }
      // (b) E a ordem e a de `data_recebimento` (nao a de insercao).
      for (const leitura of leituras) {
        expect(leitura.map((linha) => linha.solicitacao_id)).toEqual(ordemEsperada);
      }
    }
  });

  it('datas iguais (empate): as 5 leituras devolvem a mesma ordem, desempatada por id', async () => {
    const criados = await semear(['2026-12-16T12:00:00.000Z', '2026-12-16T12:00:00.000Z']);
    // Empate: a ordem e a de `solicitacao_id`, nao a de insercao.
    const ordemEsperada = [...criados].sort();

    for (const leitor of [pelaView, pelaTabela]) {
      const leituras = await cinco(leitor);
      for (const leitura of leituras) {
        expect(leitura).toEqual(leituras[0]);
      }
      for (const leitura of leituras) {
        expect(leitura.map((linha) => linha.solicitacao_id)).toEqual(ordemEsperada);
      }
    }
  });
});
