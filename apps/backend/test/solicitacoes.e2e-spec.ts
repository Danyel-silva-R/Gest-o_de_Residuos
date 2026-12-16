import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import {
  bancoAdmin,
  criarOrganizacao,
  criarUsuario,
  fecharBancoAdmin,
  limparBanco,
} from './apoio/banco';
import { Navegador, subirAplicacao } from './apoio/cliente';

/**
 * Modulo `requests` — a solicitacao nasce PENDENTE (ETAPAS.md 02 / API_HTTP.md E3).
 *
 * Fluxo HTTP completo como cidadao autenticado, com a API conectada como
 * `residuos_app` (RLS ativa). A costura admin so cria/limpa fixtures.
 */
describe('solicitacoes do cidadao (e2e)', () => {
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

  async function entrarComoCidadao(email: string): Promise<Navegador> {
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

  /** Organizacao ATIVA + bairro dele, criados pela costura admin (como o dono do banco faria). */
  async function prefeituraComBairro(
    nome: string,
  ): Promise<{ organizationId: string; bairroId: string; usuarioCidadaoId?: string }> {
    const organizacao = await criarOrganizacao({ nome });
    const org = await bancoAdmin().organizacao.findUniqueOrThrow({
      where: { id: organizacao.id },
      select: { municipioId: true },
    });
    const bairro = await bancoAdmin().bairro.create({
      data: { tenantId: organizacao.id, municipioId: org.municipioId, nome: 'Centro' },
      select: { id: true },
    });
    return { organizationId: organizacao.id, bairroId: bairro.id };
  }

  function pedidoValido(organizationId: string, bairroId: string, descricao: string) {
    return {
      organizationId,
      bairroId,
      endereco: { logradouro: 'Rua das Flores', numero: '120', referencia: 'Em frente à praça' },
      descricao,
    };
  }

  it('cadastro de solicitacao nasce PENDENTE, com historico e auditoria na mesma transacao', async () => {
    const { organizationId, bairroId } = await prefeituraComBairro('Prefeitura P');
    const navegador = await entrarComoCidadao('cidadao-p@exemplo.com');
    const cidadao = await bancoAdmin().usuario.findUniqueOrThrow({
      where: { email: 'cidadao-p@exemplo.com' },
      select: { id: true },
    });

    const resposta = await navegador.postComCsrf(
      '/api/v1/citizen/requests',
      pedidoValido(organizationId, bairroId, 'Preciso de um contêiner para entulho de reforma.'),
    );
    expect(resposta.status).toBe(201);
    const corpo = resposta.body as Record<string, unknown>;
    expect(corpo).toMatchObject({
      organizationId,
      bairro: { id: bairroId, nome: 'Centro' },
      endereco: { logradouro: 'Rua das Flores', numero: '120', complemento: null },
      situacao: 'PENDENTE',
      descricao: 'Preciso de um contêiner para entulho de reforma.',
    });
    expect(typeof corpo.id).toBe('string');
    expect(String(corpo.protocolo)).toMatch(/^SOL-\d{6}-\d{6}$/);
    // Nem o autor nem dado pessoal volta na resposta.
    expect(JSON.stringify(corpo)).not.toContain(cidadao.id);
    expect(JSON.stringify(corpo)).not.toContain('@exemplo.com');

    const gravada = await bancoAdmin().solicitacao.findUniqueOrThrow({
      where: { id: corpo.id as string },
    });
    expect(gravada.status).toBe('PENDENTE');
    expect(gravada.cidadaoId).toBe(cidadao.id);
    expect(gravada.tenantId).toBe(organizationId);

    // Historico na mesma transacao: PENDENTE, autor = o cidadao que pediu.
    const historico = await bancoAdmin().historicoSolicitacao.findMany({
      where: { solicitacaoId: gravada.id },
    });
    expect(historico).toHaveLength(1);
    expect(historico[0]).toMatchObject({
      tenantId: organizationId,
      statusAnterior: null,
      statusNovo: 'PENDENTE',
      autorId: cidadao.id,
    });

    // Auditoria na mesma transacao, no tenant da solicitacao.
    const auditoria = await bancoAdmin().auditoria.findMany();
    expect(auditoria).toHaveLength(1);
    expect(auditoria[0]).toMatchObject({
      tenantId: organizationId,
      usuarioId: cidadao.id,
      acao: 'SOLICITACAO_CRIADA',
      entidade: 'solicitacao',
      entidadeId: gravada.id,
    });
  });

  it('a listagem devolve so as solicitacoes do proprio cidadao', async () => {
    const { organizationId, bairroId } = await prefeituraComBairro('Prefeitura L');
    const cidadaoA = await entrarComoCidadao('cidadao-a@exemplo.com');
    const cidadaoB = await entrarComoCidadao('cidadao-b@exemplo.com');

    const pedidoA = await cidadaoA.postComCsrf(
      '/api/v1/citizen/requests',
      pedidoValido(organizationId, bairroId, 'Solicitacao do cidadao A, entulho.'),
    );
    expect(pedidoA.status).toBe(201);
    const pedidoB = await cidadaoB.postComCsrf(
      '/api/v1/citizen/requests',
      pedidoValido(organizationId, bairroId, 'Solicitacao do cidadao B, entulho.'),
    );
    expect(pedidoB.status).toBe(201);

    const listaA = await cidadaoA.get('/api/v1/citizen/requests');
    expect(listaA.status).toBe(200);
    const corpoA = listaA.body as {
      items: { id: string }[];
      meta: { page: number; pageSize: number; total: number };
    };
    expect(corpoA.meta).toEqual({ page: 1, pageSize: 20, total: 1 });
    expect(corpoA.items.map((item) => item.id)).toEqual([(pedidoA.body as { id: string }).id]);
    expect(JSON.stringify(listaA.body)).not.toContain((pedidoB.body as { id: string }).id);

    // O detalhe da PROPRIA solicitacao responde 200.
    const detalhe = await cidadaoA.get(
      `/api/v1/citizen/requests/${(pedidoA.body as { id: string }).id}`,
    );
    expect(detalhe.status).toBe(200);
  });

  it('cidadao pede em duas organizacoes na mesma sessao e lista por organizacao', async () => {
    // D4 + D12: a leitura resolve o tenant pelas SOLICITACOES do proprio
    // cidadao (`TenantService.tenantsDoCidadao`), nunca pelo corpo ou pela
    // query; a escrita usa o `organizationId` do corpo, aceito quando a
    // organizacao esta ATIVA — inclusive a primeira vez numa prefeitura nova.
    const prefeituraA = await prefeituraComBairro('Prefeitura V-A');
    const prefeituraB = await prefeituraComBairro('Prefeitura V-B');
    const navegador = await entrarComoCidadao('cidadao-v@exemplo.com');

    // Primeiro pedido em A: o cidadao nao tem historico nenhum.
    const pedidoA = await navegador.postComCsrf(
      '/api/v1/citizen/requests',
      pedidoValido(prefeituraA.organizationId, prefeituraA.bairroId, 'Pedido na prefeitura A.'),
    );
    expect(pedidoA.status).toBe(201);
    expect(pedidoA.body).toMatchObject({
      organizationId: prefeituraA.organizationId,
      situacao: 'PENDENTE',
    });
    const idA = (pedidoA.body as { id: string }).id;

    // Segundo pedido em B, na MESMA sessao e sem historico em B (D12): o
    // `?organizationId=` da leitura nao e necessario nem deve ser exigido.
    const pedidoB = await navegador.postComCsrf(
      '/api/v1/citizen/requests',
      pedidoValido(prefeituraB.organizationId, prefeituraB.bairroId, 'Pedido na prefeitura B.'),
    );
    expect(pedidoB.status).toBe(201);
    const idB = (pedidoB.body as { id: string }).id;
    expect(idB).not.toBe(idA);
    expect(pedidoB.body).toMatchObject({ organizationId: prefeituraB.organizationId });

    // Sem filtro: enxerga UM tenant real (nunca 0 por falta de `app.tenant_id`
    // — a regressao que motivou este teste), so o do proprio cidadao.
    const semFiltro = await navegador.get('/api/v1/citizen/requests');
    expect(semFiltro.status).toBe(200);
    const corpoSemFiltro = semFiltro.body as {
      items: { id: string }[];
      meta: { total: number };
    };
    expect(corpoSemFiltro.meta.total).toBe(1);
    expect([idA, idB]).toContain(corpoSemFiltro.items[0]?.id);

    // Agora A e B sao tenants reais dele: cada filtro devolve o seu item.
    for (const [organizacao, idEsperado] of [
      [prefeituraA.organizationId, idA],
      [prefeituraB.organizationId, idB],
    ] as const) {
      const filtrada = await navegador.get(
        `/api/v1/citizen/requests?organizationId=${organizacao}`,
      );
      expect(filtrada.status).toBe(200);
      expect(filtrada.body).toMatchObject({ meta: { total: 1 } });
      expect((filtrada.body as { items: { id: string }[] }).items.map((item) => item.id)).toEqual([
        idEsperado,
      ]);
    }

    // Organizacao em que ele NAO pediu nada: o filtro nao inventa tenant.
    const outra = await prefeituraComBairro('Prefeitura V-C');
    const filtroC = await navegador.get(
      `/api/v1/citizen/requests?organizationId=${outra.organizationId}`,
    );
    expect(filtroC.status).toBe(200);
    expect(filtroC.body).toMatchObject({
      items: [],
      meta: { total: 0 },
    });
    expect(JSON.stringify(filtroC.body)).not.toContain(idA);
    expect(JSON.stringify(filtroC.body)).not.toContain(idB);
  });

  it('criar em organizacao INATIVA responde 404 (nunca grava num tenant que nao opera)', async () => {
    const inativa = await criarOrganizacao({ nome: 'Prefeitura Inativa', status: 'INATIVA' });
    const municipio = await bancoAdmin().organizacao.findUniqueOrThrow({
      where: { id: inativa.id },
      select: { municipioId: true },
    });
    const bairro = await bancoAdmin().bairro.create({
      data: { tenantId: inativa.id, municipioId: municipio.municipioId, nome: 'Centro' },
      select: { id: true },
    });
    const navegador = await entrarComoCidadao('cidadao-inativa@exemplo.com');

    const resposta = await navegador.postComCsrf(
      '/api/v1/citizen/requests',
      pedidoValido(inativa.id, bairro.id, 'Pedido para prefeitura que nao opera.'),
    );
    expect(resposta.status).toBe(404);
    expect(await bancoAdmin().solicitacao.count()).toBe(0);
    expect(await bancoAdmin().enderecoAtendimento.count()).toBe(0);
  });

  it('organizacao inexistente e inativa respondem o MESMO 404, e a varredura cai no rate limit', async () => {
    // D12: o 201/404 enumeira organizacoes por desenho (o cadastro publico ja
    // lista as ATIVA). O que nao pode acontecer: a resposta distinguir "nao
    // existe" de "existe mas inativa", nem a sonda rodar sem teto.
    const inativa = await criarOrganizacao({ nome: 'Prefeitura Sonda', status: 'INATIVA' });
    const municipio = await bancoAdmin().organizacao.findUniqueOrThrow({
      where: { id: inativa.id },
      select: { municipioId: true },
    });
    const bairro = await bancoAdmin().bairro.create({
      data: { tenantId: inativa.id, municipioId: municipio.municipioId, nome: 'Centro' },
      select: { id: true },
    });
    const navegador = await entrarComoCidadao('cidadao-sonda@exemplo.com');

    const daInativa = await navegador.postComCsrf(
      '/api/v1/citizen/requests',
      pedidoValido(inativa.id, bairro.id, 'Pedido para prefeitura que nao opera.'),
    );
    const daInexistente = await navegador.postComCsrf(
      '/api/v1/citizen/requests',
      pedidoValido(randomUUID(), randomUUID(), 'Pedido para organizacao inexistente.'),
    );
    expect(daInativa.status).toBe(404);
    expect(daInexistente.status).toBe(404);
    // Uniforme: mesmo codigo e mesma mensagem, sem revelar o estado da
    // organizacao (o `requestId` do envelope difere a cada resposta).
    const semRequestId = (corpo: unknown) => {
      const { requestId, ...resto } = corpo as Record<string, unknown>;
      expect(requestId).toBeTruthy();
      return resto;
    };
    expect(semRequestId(daInativa.body)).toEqual(semRequestId(daInexistente.body));
    expect(daInativa.body).toMatchObject({ code: 'NotFound' });
    expect(await bancoAdmin().solicitacao.count()).toBe(0);

    // 5 recusas cabem (as 2 acima + 3); a 6a estoura o teto de varredura.
    for (let tentativa = 0; tentativa < 3; tentativa += 1) {
      const extra = await navegador.postComCsrf(
        '/api/v1/citizen/requests',
        pedidoValido(randomUUID(), randomUUID(), 'Mais uma sonda de organizacao.'),
      );
      expect(extra.status).toBe(404);
    }
    const sexta = await navegador.postComCsrf(
      '/api/v1/citizen/requests',
      pedidoValido(randomUUID(), randomUUID(), 'Sonda alem do teto, deve ser barrada.'),
    );
    expect(sexta.status).toBe(429);
    expect(sexta.body).toMatchObject({ code: 'TooManyRequests' });
    expect(await bancoAdmin().solicitacao.count()).toBe(0);
  });

  it('cidadao A pedindo a solicitacao do cidadao B recebe 404', async () => {
    const { organizationId, bairroId } = await prefeituraComBairro('Prefeitura 404');
    const cidadaoA = await entrarComoCidadao('cidadao-a@exemplo.com');
    const cidadaoB = await entrarComoCidadao('cidadao-b@exemplo.com');

    const pedidoB = await cidadaoB.postComCsrf(
      '/api/v1/citizen/requests',
      pedidoValido(organizationId, bairroId, 'Solicitacao do cidadao B, entulho.'),
    );
    expect(pedidoB.status).toBe(201);
    const idDeB = (pedidoB.body as { id: string }).id;

    // Aceite da etapa: nunca 403 (isso confirmaria que a solicitacao existe), sempre 404.
    const cruzado = await cidadaoA.get(`/api/v1/citizen/requests/${idDeB}`);
    expect(cruzado.status).toBe(404);
    expect(cruzado.body).toMatchObject({ code: 'NotFound' });
    expect(JSON.stringify(cruzado.body)).not.toContain(idDeB);

    // E continua 404 mesmo com id inexistente ou mal formado.
    expect((await cidadaoA.get('/api/v1/citizen/requests/nao-e-uuid')).status).toBe(404);
  });

  it('POST sem X-CSRF-Token responde 403 e nada e gravado', async () => {
    const { organizationId, bairroId } = await prefeituraComBairro('Prefeitura CSRF');
    const navegador = await entrarComoCidadao('cidadao-csrf@exemplo.com');
    const antes = {
      solicitacoes: await bancoAdmin().solicitacao.count(),
      historico: await bancoAdmin().historicoSolicitacao.count(),
      auditoria: await bancoAdmin().auditoria.count(),
      enderecos: await bancoAdmin().enderecoAtendimento.count(),
    };

    const semCabecalho = await navegador.post(
      '/api/v1/citizen/requests',
      pedidoValido(organizationId, bairroId, 'Tentativa sem CSRF, deve ser recusada.'),
    );
    expect(semCabecalho.status).toBe(403);
    expect(semCabecalho.body).toMatchObject({ code: 'CsrfInvalid' });

    const tokenForjado = await navegador.post(
      '/api/v1/citizen/requests',
      pedidoValido(organizationId, bairroId, 'Tentativa com CSRF forjado, recusada.'),
      { 'X-CSRF-Token': 'forjado.forjado' },
    );
    expect(tokenForjado.status).toBe(403);

    expect({
      solicitacoes: await bancoAdmin().solicitacao.count(),
      historico: await bancoAdmin().historicoSolicitacao.count(),
      auditoria: await bancoAdmin().auditoria.count(),
      enderecos: await bancoAdmin().enderecoAtendimento.count(),
    }).toEqual(antes);
  });

  it('rota do cidadao exige sessao (401) e entrada invalida responde 400 sem gravar', async () => {
    const { organizationId, bairroId } = await prefeituraComBairro('Prefeitura 400');
    const anonimo = new Navegador(app);
    expect((await anonimo.get('/api/v1/citizen/requests')).status).toBe(401);
    expect(
      (
        await anonimo.post('/api/v1/citizen/requests', {
          organizationId,
          bairroId,
          endereco: { logradouro: 'X', numero: '1' },
          descricao: 'sem sessao e sem csrf',
        })
      ).status,
    ).toBe(401);

    const navegador = await entrarComoCidadao('cidadao-400@exemplo.com');
    const invalido = await navegador.postComCsrf('/api/v1/citizen/requests', {
      organizationId: 'nao-e-uuid',
      bairroId,
      endereco: { logradouro: '', numero: '1' },
      descricao: 'curta',
    });
    expect(invalido.status).toBe(400);
    expect(invalido.body).toMatchObject({ code: 'InputInvalid' });
    expect(await bancoAdmin().solicitacao.count()).toBe(0);
    expect((await navegador.get('/api/v1/citizen/requests?pageSize=500')).status).toBe(400);
  });
});
