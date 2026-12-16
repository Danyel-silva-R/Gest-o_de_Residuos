import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import type { ConteinerSituacao } from '@prisma/client';
import {
  bancoAdmin,
  criarOrganizacao,
  criarUsuario,
  fecharBancoAdmin,
  limparBanco,
  vincular,
} from './apoio/banco';
import { Navegador, subirAplicacao } from './apoio/cliente';

/**
 * Decide a solicitacao — `POST /organizations/{id}/requests/{requestId}/approve`
 * e `/reject` (API_HTTP.md E4, ETAPAS.md 02):
 *
 * - aprovar SEM estoque -> `EM_FILA` (nunca erro); COM estoque -> `APROVADA`;
 * - a fila e a `vw_fila_fifo` (data_recebimento, solicitacao_id), inclusive no
 *   desempate por id de 3 pedidos com a MESMA data;
 * - rejeitar exige motivo -> `REJEITADA`;
 * - transicao invalida -> 409 e nada gravado;
 * - historico + auditoria na mesma transacao em toda transicao;
 * - org da URL fora do vinculo 404, papel insuficiente 403, sem CSRF 403.
 */
describe('decidir solicitacoes (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await subirAplicacao();
  });

  beforeEach(async () => {
    await limparBanco();
  });

  afterAll(async () => {
    await app.close();
    await fecharBancoAdmin();
  });

  type PapelMunicipal = 'RECEPIONISTA' | 'OPERADOR' | 'SECRETARIO' | 'ADMINISTRADOR_MUNICIPAL';

  /** Prefeitura ATIVA + bairro + configuracao, criados pela costura admin (dono do banco). */
  async function prefeitura(nome: string): Promise<{ organizationId: string; bairroId: string }> {
    const organizacao = await criarOrganizacao({ nome });
    const org = await bancoAdmin().organizacao.findUniqueOrThrow({
      where: { id: organizacao.id },
      select: { municipioId: true },
    });
    const bairro = await bancoAdmin().bairro.create({
      data: { tenantId: organizacao.id, municipioId: org.municipioId, nome: 'Centro' },
      select: { id: true },
    });
    await bancoAdmin().configuracaoOrganizacao.create({
      data: { tenantId: organizacao.id },
      select: { id: true },
    });
    return { organizationId: organizacao.id, bairroId: bairro.id };
  }

  async function entrarComo(
    email: string,
    organizationId: string,
    papel: PapelMunicipal,
  ): Promise<Navegador> {
    const usuario = await criarUsuario({ email });
    await vincular(organizationId, usuario.id, papel);
    const navegador = new Navegador(app);
    await navegador.pegarCsrf();
    const login = await navegador.postComCsrf('/api/v1/auth/login', {
      email: usuario.email,
      senha: usuario.senha,
    });
    expect(login.status).toBe(200);
    return navegador;
  }

  async function cidadao(email: string): Promise<Navegador> {
    const usuario = await criarUsuario({ email });
    const navegador = new Navegador(app);
    await navegador.pegarCsrf();
    const login = await navegador.postComCsrf('/api/v1/auth/login', {
      email: usuario.email,
      senha: usuario.senha,
    });
    expect(login.status).toBe(200);
    return navegador;
  }

  /** Pedido criado pela rota do cidadao: nasce PENDENTE (micro-tarefa 1). */
  async function pedido(
    navegador: Navegador,
    organizationId: string,
    bairroId: string,
  ): Promise<string> {
    const resposta = await navegador.postComCsrf('/api/v1/citizen/requests', {
      organizationId,
      bairroId,
      endereco: { logradouro: 'Rua das Flores', numero: '120' },
      descricao: 'Preciso de um contêiner para entulho de reforma.',
    });
    expect(resposta.status).toBe(201);
    return (resposta.body as { id: string }).id;
  }

  /** Contêiner no tenant (situacao `DISPONIVEL` e o default do banco). */
  async function conteiner(tenantId: string, situacao?: ConteinerSituacao) {
    return bancoAdmin().conteiner.create({
      data: {
        tenantId,
        codigo: `CT-${randomUUID().slice(0, 8)}`,
        ...(situacao ? { situacao } : {}),
      },
      select: { id: true },
    });
  }

  const registroAtual = async (solicitacaoId: string) => {
    const solicitacao = await bancoAdmin().solicitacao.findUniqueOrThrow({
      where: { id: solicitacaoId },
      select: {
        tenantId: true,
        status: true,
        rejeicaoMotivo: true,
        analisadoEm: true,
        aprovadoEm: true,
      },
    });
    const { tenantId, ...estado } = solicitacao;
    return {
      ...estado,
      historico: await bancoAdmin().historicoSolicitacao.count({ where: { solicitacaoId } }),
      auditoria: await bancoAdmin().auditoria.count(),
      fila: await bancoAdmin().filaAtendimento.count({ where: { solicitacaoId } }),
      // O tenant inteiro, na ordem da view: a posicao de uma linha so e verdade
      // no retrato completo (ver `fila.ts`). Comparamos contagem E conteudo.
      tenantEsperado: tenantId,
    };
  };

  const filaDoTenant = async (tenantId: string) =>
    bancoAdmin().$queryRaw<
      { solicitacao_id: string; posicao: number; posicao_fifo: bigint; situacao: string }[]
    >`
      SELECT v.solicitacao_id, f.posicao, v.posicao_fifo, f.situacao
        FROM "vw_fila_fifo" v
        INNER JOIN "fila_atendimento" f
          ON f.tenant_id = v.tenant_id AND f.solicitacao_id = v.solicitacao_id
       WHERE v.tenant_id = ${tenantId}::uuid
       ORDER BY v.posicao_fifo`;

  it('aprovar SEM estoque disponivel leva a EM_FILA (nao e erro) e grava historico + auditoria', async () => {
    const { organizationId, bairroId } = await prefeitura('Prefeitura Sem Estoque');
    const pedidoCidadao = await pedido(
      await cidadao('cidadao-sem-estoque@exemplo.com'),
      organizationId,
      bairroId,
    );
    // Existe contêiner no tenant, mas NAO disponivel: entrar em manutencao
    // continua "sem estoque" — o estado e a conta.
    await conteiner(organizationId, 'EM_MANUTENCAO');
    const recepcionista = await entrarComo(
      'recepcionista-sem-estoque@exemplo.com',
      organizationId,
      'RECEPIONISTA',
    );

    const resposta = await recepcionista.postComCsrf(
      `/api/v1/organizations/${organizationId}/requests/${pedidoCidadao}/approve`,
      { comentario: 'Vistoria concluida.' },
    );
    expect(resposta.status).toBe(200);
    expect(resposta.body).toMatchObject({ id: pedidoCidadao, situacao: 'EM_FILA' });

    const gravado = await bancoAdmin().solicitacao.findUniqueOrThrow({
      where: { id: pedidoCidadao },
      select: { status: true, analisadoEm: true, aprovadoEm: true },
    });
    expect(gravado.status).toBe('EM_FILA');
    expect(gravado.analisadoEm).not.toBeNull();
    expect(gravado.aprovadoEm).not.toBeNull();

    const historico = await bancoAdmin().historicoSolicitacao.findMany({
      where: { solicitacaoId: pedidoCidadao },
      orderBy: { dataRegistro: 'asc' },
      select: { statusAnterior: true, statusNovo: true, autorId: true, comentario: true },
    });
    expect(historico.map((linha) => [linha.statusAnterior, linha.statusNovo])).toEqual([
      [null, 'PENDENTE'],
      ['PENDENTE', 'EM_FILA'],
    ]);
    expect(historico[1]?.autorId).toBeTruthy();

    const auditoria = await bancoAdmin().auditoria.findMany({
      select: { tenantId: true, acao: true, entidade: true, entidadeId: true, usuarioId: true },
    });
    const decidida = auditoria.filter((linha) => linha.acao === 'SOLICITACAO_APROVADA');
    expect(decidida).toHaveLength(1);
    expect(decidida[0]).toMatchObject({
      tenantId: organizationId,
      entidade: 'solicitacao',
      entidadeId: pedidoCidadao,
    });

    // Fila: AGUARDANDO, com posicao igual a da view (lida do tenant inteiro).
    expect(resposta.body).toMatchObject({ posicaoNaFila: 1 });
    expect(
      (
        await bancoAdmin().filaAtendimento.findMany({
          where: { solicitacaoId: pedidoCidadao },
          select: { situacao: true, tenantId: true },
        })
      ).map((linha) => ({
        ...linha,
        tenantId: linha.tenantId === organizationId,
      })),
    ).toEqual([{ situacao: 'AGUARDANDO', tenantId: true }]);
    expect(await filaDoTenant(organizationId)).toEqual([
      { solicitacao_id: pedidoCidadao, posicao: 1, posicao_fifo: 1n, situacao: 'AGUARDANDO' },
    ]);
  });

  it('aprovar COM estoque disponivel leva a APROVADA e NAO aloca (alocacao e da micro-tarefa 3)', async () => {
    const { organizationId, bairroId } = await prefeitura('Prefeitura Com Estoque');
    const pedidoCidadao = await pedido(
      await cidadao('cidadao-com-estoque@exemplo.com'),
      organizationId,
      bairroId,
    );
    await conteiner(organizationId);
    const recepcionista = await entrarComo(
      'recepcionista-com-estoque@exemplo.com',
      organizationId,
      'RECEPIONISTA',
    );

    const resposta = await recepcionista.postComCsrf(
      `/api/v1/organizations/${organizationId}/requests/${pedidoCidadao}/approve`,
    );
    expect(resposta.status).toBe(200);
    expect(resposta.body).toMatchObject({ id: pedidoCidadao, situacao: 'APROVADA' });

    const gravado = await bancoAdmin().solicitacao.findUniqueOrThrow({
      where: { id: pedidoCidadao },
      select: { status: true },
    });
    expect(gravado.status).toBe('APROVADA');
    expect(await bancoAdmin().alocacao.count({ where: { solicitacaoId: pedidoCidadao } })).toBe(0);
    expect(
      await bancoAdmin().filaAtendimento.count({ where: { solicitacaoId: pedidoCidadao } }),
    ).toBe(0);
    expect(
      (
        await bancoAdmin().historicoSolicitacao.findMany({
          where: { solicitacaoId: pedidoCidadao },
        })
      )
        .map((linha) => [linha.statusAnterior, linha.statusNovo])
        .slice(-1),
    ).toEqual([['PENDENTE', 'APROVADA']]);
    // Com estoque ninguem entra na fila: o tenant continua com a fila vazia.
    expect(await filaDoTenant(organizationId)).toEqual([]);
  });

  it('rejeitar exige motivo: sem motivo 400 e nada gravado; com motivo REJEITADA', async () => {
    const { organizationId, bairroId } = await prefeitura('Prefeitura Rejeicao');
    const pedidoCidadao = await pedido(
      await cidadao('cidadao-rejeicao@exemplo.com'),
      organizationId,
      bairroId,
    );
    const recepcionista = await entrarComo(
      'recepcionista-rejeicao@exemplo.com',
      organizationId,
      'RECEPIONISTA',
    );
    const antes = await registroAtual(pedidoCidadao);

    for (const corpo of [{}, { motivo: '   ' }, { motivo: '' }]) {
      const semMotivo = await recepcionista.postComCsrf(
        `/api/v1/organizations/${organizationId}/requests/${pedidoCidadao}/reject`,
        corpo,
      );
      expect(semMotivo.status).toBe(400);
      expect(semMotivo.body).toMatchObject({ code: 'InputInvalid' });
    }
    expect(await registroAtual(pedidoCidadao)).toEqual(antes);

    const resposta = await recepcionista.postComCsrf(
      `/api/v1/organizations/${organizationId}/requests/${pedidoCidadao}/reject`,
      { motivo: 'Endereco fora da area de coleta.' },
    );
    expect(resposta.status).toBe(200);
    expect(resposta.body).toMatchObject({ id: pedidoCidadao, situacao: 'REJEITADA' });

    const gravado = await bancoAdmin().solicitacao.findUniqueOrThrow({
      where: { id: pedidoCidadao },
      select: { status: true, rejeicaoMotivo: true, analisadoEm: true, aprovadoEm: true },
    });
    expect(gravado.status).toBe('REJEITADA');
    expect(gravado.rejeicaoMotivo).toBe('Endereco fora da area de coleta.');
    expect(gravado.analisadoEm).not.toBeNull();
    expect(gravado.aprovadoEm).toBeNull();
    expect(await bancoAdmin().auditoria.count({ where: { acao: 'SOLICITACAO_REJEITADA' } })).toBe(
      1,
    );
    expect(await registroAtual(pedidoCidadao)).toMatchObject({ historico: 2, fila: 0 });
  });

  it('FIFO comprovado: a vw_fila_fifo devolve (data_recebimento, id) — 3 na mesma data', async () => {
    // Aceite da etapa: "FIFO por data_recebimento com desempate por id (3
    // pedidos com a mesma data)". Se a ordem dependesse so da data — e as tres
    // tem a MESMA — nenhuma assercao distinguiria a ordem correta da invertida;
    // o desempate por id e a unica coisa que pode decidir aqui.
    const maisAntigo = new Date('2026-12-16T09:00:00.000Z');
    const mesmoInstante = new Date('2026-12-16T12:00:00.000Z');

    let fixture!: { organizationId: string; bairroId: string };
    let pedidos: string[] = [];
    let emOrdemDeId: string[] = [];
    let maisAntigoId = '';
    do {
      if (pedidos.length > 0) {
        // 3 ids aleatorios caem na ordem de criacao em ~1 de 6 execucoes; sem a
        // recriacao o teste as vezes diria "desempate provado" sem provar nada.
        await limparBanco();
        pedidos = [];
      }
      const prefeituraFifo = await prefeitura('Prefeitura FIFO');
      fixture = {
        organizationId: prefeituraFifo.organizationId,
        bairroId: prefeituraFifo.bairroId,
      };
      const cidadaoFifo = await cidadao('cidadao-fifo@exemplo.com');
      for (let indice = 0; indice < 3; indice += 1) {
        const id = await pedido(cidadaoFifo, fixture.organizationId, fixture.bairroId);
        await bancoAdmin().solicitacao.update({
          where: { id },
          data: { dataRecebimento: mesmoInstante },
        });
        pedidos.push(id);
      }
      emOrdemDeId = [...pedidos].sort();
    } while (emOrdemDeId.join() === pedidos.join());

    // Um quarto pedido DOCUMENTALMENTE mais antigo (09:00 < 12:00) e com o MENOR
    // id de todos: se a ordem fosse pelo id (ou pela entrada na fila), ele
    // abriria a fila. Pela regra do banco, ele tambem abre — mas por causa da
    // data. A prova do desempate e a linha de baixo: o pedido de 09:00 sai e a
    // fila dos tres de 12:00 continua em ordem de id.
    const cidadaoFifo = await cidadao('cidadao-fifo-2@exemplo.com');
    maisAntigoId = await pedido(cidadaoFifo, fixture.organizationId, fixture.bairroId);
    await bancoAdmin().solicitacao.update({
      where: { id: maisAntigoId },
      data: { dataRecebimento: maisAntigo },
    });

    const recepcionista = await entrarComo(
      'recepcionista-fifo@exemplo.com',
      fixture.organizationId,
      'RECEPIONISTA',
    );
    // Aprovar o mais antigo por ultimo e os tres empatados em ordem INVERSA de
    // id: nenhuma posicao pode sair da hora de aprovacao.
    for (const id of [...emOrdemDeId, maisAntigoId]) {
      const resposta = await recepcionista.postComCsrf(
        `/api/v1/organizations/${fixture.organizationId}/requests/${id}/approve`,
      );
      expect(resposta.status).toBe(200);
      expect(resposta.body).toMatchObject({ situacao: 'EM_FILA' });
    }

    // A ORDEM vem da view. Lida pelo admin: sem RLS, sem o codigo da app, e com
    // o tenant inteiro (posicao_fifo e relativa ao tenant — ver `fila.ts`).
    const daView = await bancoAdmin().$queryRaw<
      { solicitacao_id: string; data_recebimento: Date; posicao: number; posicao_fifo: bigint }[]
    >`
      SELECT v.solicitacao_id, v.data_recebimento, f.posicao, v.posicao_fifo
        FROM "vw_fila_fifo" v
        INNER JOIN "fila_atendimento" f
          ON f.tenant_id = v.tenant_id AND f.solicitacao_id = v.solicitacao_id
       WHERE v.tenant_id = ${fixture.organizationId}::uuid
       ORDER BY v.posicao_fifo`;
    // `[mais antigo (09:00)] + os tres de 12:00 em ordem de ID`.
    expect(daView.map((linha) => linha.solicitacao_id)).toEqual([maisAntigoId, ...emOrdemDeId]);
    expect(daView.map((linha) => Number(linha.posicao_fifo))).toEqual([1, 2, 3, 4]);
    // A coluna gravada espelha a view (o codigo nunca diverge do banco).
    expect(daView.map((linha) => linha.posicao)).toEqual([1, 2, 3, 4]);

    // O desempate provado: os tres de 12:00 tem a data IGUAL entre si e o
    // pedido de 09:00 e o unico com outra data.
    const datas = daView.map((linha) => linha.data_recebimento.getTime());
    expect(datas).toEqual([
      maisAntigo.getTime(),
      mesmoInstante.getTime(),
      mesmoInstante.getTime(),
      mesmoInstante.getTime(),
    ]);
    expect(new Set(datas.slice(1)).size).toBe(1);
    // E a ordem deles NAO e a de entrada na fila (a aprovacao foi na inversa).
    expect(daView.slice(1).map((linha) => linha.solicitacao_id)).toEqual(emOrdemDeId);
  });

  it('transicao invalida responde 409 e nada e gravado', async () => {
    const { organizationId, bairroId } = await prefeitura('Prefeitura 409');
    const pedidoCidadao = await pedido(
      await cidadao('cidadao-409@exemplo.com'),
      organizationId,
      bairroId,
    );
    const recepcionista = await entrarComo(
      'recepcionista-409@exemplo.com',
      organizationId,
      'RECEPIONISTA',
    );
    // Sem contêiner no tenant: aprovar vira EM_FILA. (A decisao com estoque e
    // provada no teste dedicado; aqui o que importa e a repeticao.)
    const rota = (acao: 'approve' | 'reject') =>
      `/api/v1/organizations/${organizationId}/requests/${pedidoCidadao}/${acao}`;

    // Aprovar o que ja esta EM_FILA.
    expect((await recepcionista.postComCsrf(rota('approve'))).status).toBe(200);
    const aposAprovar = await registroAtual(pedidoCidadao);
    expect(aposAprovar.status).toBe('EM_FILA');
    const repetida = await recepcionista.postComCsrf(rota('approve'));
    expect(repetida.status).toBe(409);
    expect(repetida.body).toMatchObject({ code: 'RequestStateInvalid' });
    expect(await registroAtual(pedidoCidadao)).toEqual(aposAprovar);

    // Rejeitar o que esta na fila: 409 e nada gravado (a tentativa nao tira o
    // pedido da fila nem mexe no historico).
    const rejeitarEmFila = await recepcionista.postComCsrf(rota('reject'), {
      motivo: 'Tentativa tardia de rejeicao.',
    });
    expect(rejeitarEmFila.status).toBe(409);
    expect(rejeitarEmFila.body).toMatchObject({ code: 'RequestStateInvalid' });
    expect(await registroAtual(pedidoCidadao)).toEqual(aposAprovar);
    expect(
      await bancoAdmin().solicitacao.findUniqueOrThrow({
        where: { id: pedidoCidadao },
        select: { rejeicaoMotivo: true },
      }),
    ).toEqual({ rejeicaoMotivo: null });
  });

  it('org de outro vinculo 404, papel insuficiente 403 e solicitacao de outra organizacao 404', async () => {
    const orgA = await prefeitura('Prefeitura A');
    const orgB = await prefeitura('Prefeitura B');
    const pedidoB = await pedido(
      await cidadao('cidadao-b@exemplo.com'),
      orgB.organizationId,
      orgB.bairroId,
    );
    const recepcionistaA = await entrarComo(
      'recepcionista-a@exemplo.com',
      orgA.organizationId,
      'RECEPIONISTA',
    );
    const antes = await registroAtual(pedidoB);

    // URL de B com vinculo em A: 404 (nunca 403 — nao revelar que B existe).
    for (const acao of ['approve', 'reject'] as const) {
      const cruzado = await recepcionistaA.postComCsrf(
        `/api/v1/organizations/${orgB.organizationId}/requests/${pedidoB}/${acao}`,
        { motivo: 'Sem competencia para decidir.' },
      );
      expect(cruzado.status).toBe(404);
      expect(cruzado.body).toMatchObject({ code: 'NotFound' });
    }

    // Recepcionista de A aprovando (URL de A) o pedido de B: 404, sem gravar.
    const idDeOutraOrganizacao = await recepcionistaA.postComCsrf(
      `/api/v1/organizations/${orgA.organizationId}/requests/${pedidoB}/approve`,
    );
    expect(idDeOutraOrganizacao.status).toBe(404);
    expect(await registroAtual(pedidoB)).toEqual(antes);

    // Papel insuficiente: o cidadao nao decide nada (403) e nada e gravado.
    const cidadaoB = await cidadao('cidadao-decidindo@exemplo.com');
    for (const acao of ['approve', 'reject'] as const) {
      const negado = await cidadaoB.postComCsrf(
        `/api/v1/organizations/${orgB.organizationId}/requests/${pedidoB}/${acao}`,
        { motivo: 'Cidadao tentando decidir.' },
      );
      expect(negado.status).toBe(403);
    }
    expect(await registroAtual(pedidoB)).toEqual(antes);

    // Recepcionista de A, dentro do vinculo, decide o pedido de A (A sem
    // contêiner no tenant: a decisao vira EM_FILA).
    const pedidoA = await pedido(
      await cidadao('cidadao-a@exemplo.com'),
      orgA.organizationId,
      orgA.bairroId,
    );
    const proprio = await recepcionistaA.postComCsrf(
      `/api/v1/organizations/${orgA.organizationId}/requests/${pedidoA}/approve`,
    );
    expect(proprio.status).toBe(200);
    expect(proprio.body).toMatchObject({ situacao: 'EM_FILA', posicaoNaFila: 1 });
    expect(
      await bancoAdmin().solicitacao.findUniqueOrThrow({
        where: { id: pedidoA },
        select: { status: true },
      }),
    ).toEqual({ status: 'EM_FILA' });
    // O numero acima e o da fila DO TENANT certo: sai da view, sem RLS e com o
    // tenant inteiro (uma fila de outro tenant tambem teria posicao 1).
    expect(await filaDoTenant(orgA.organizationId)).toEqual([
      { solicitacao_id: pedidoA, posicao: 1, posicao_fifo: 1n, situacao: 'AGUARDANDO' },
    ]);
    // E o pedido de B, que ninguem decidiu, continua fora da fila.
    expect(await filaDoTenant(orgB.organizationId)).toEqual([]);
  });

  it('POST sem X-CSRF-Token responde 403 e nada e gravado', async () => {
    const { organizationId, bairroId } = await prefeitura('Prefeitura CSRF');
    const pedidoCidadao = await pedido(
      await cidadao('cidadao-csrf@exemplo.com'),
      organizationId,
      bairroId,
    );
    const recepcionista = await entrarComo(
      'recepcionista-csrf@exemplo.com',
      organizationId,
      'RECEPIONISTA',
    );
    const antes = await registroAtual(pedidoCidadao);

    for (const [acao, corpo] of [
      ['approve', undefined],
      ['reject', { motivo: 'Sem CSRF, deve ser recusado.' }],
    ] as const) {
      const semCabecalho = await recepcionista.post(
        `/api/v1/organizations/${organizationId}/requests/${pedidoCidadao}/${acao}`,
        corpo,
      );
      expect(semCabecalho.status).toBe(403);
      expect(semCabecalho.body).toMatchObject({ code: 'CsrfInvalid' });

      const forjado = await recepcionista.post(
        `/api/v1/organizations/${organizationId}/requests/${pedidoCidadao}/${acao}`,
        corpo,
        { 'X-CSRF-Token': 'forjado.forjado' },
      );
      expect(forjado.status).toBe(403);
    }
    expect(await registroAtual(pedidoCidadao)).toEqual(antes);
  });

  it('rota de decisao exige sessao (401) e solicitacao inexistente responde 404', async () => {
    const { organizationId, bairroId } = await prefeitura('Prefeitura 401');
    const pedidoCidadao = await pedido(
      await cidadao('cidadao-401@exemplo.com'),
      organizationId,
      bairroId,
    );
    const anonimo = new Navegador(app);
    expect(
      (
        await anonimo.post(
          `/api/v1/organizations/${organizationId}/requests/${pedidoCidadao}/approve`,
        )
      ).status,
    ).toBe(401);

    const recepcionista = await entrarComo(
      'recepcionista-401@exemplo.com',
      organizationId,
      'RECEPIONISTA',
    );
    for (const id of [randomUUID(), 'nao-e-uuid']) {
      const inexistente = await recepcionista.postComCsrf(
        `/api/v1/organizations/${organizationId}/requests/${id}/approve`,
      );
      expect(inexistente.status).toBe(404);
    }
    // O pedido legitimo continua PENDENTE.
    expect((await registroAtual(pedidoCidadao)).status).toBe('PENDENTE');
  });
});
