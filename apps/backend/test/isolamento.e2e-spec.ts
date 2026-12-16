import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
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
 * Isolamento por tenant na borda HTTP (RF01 / RNF07).
 * Aceite: "Funcionario da organizacao A pedindo por B recebe 404".
 */
describe('isolamento por tenant (e2e)', () => {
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

  async function entrarComoAdmin(email: string, tenantId: string): Promise<Navegador> {
    const usuario = await criarUsuario({ email });
    await vincular(tenantId, usuario.id, 'ADMINISTRADOR_MUNICIPAL');
    const navegador = new Navegador(app);
    await navegador.pegarCsrf();
    const resposta = await navegador.postComCsrf('/api/v1/auth/login', {
      email: usuario.email,
      senha: usuario.senha,
    });
    expect(resposta.status).toBe(200);
    return navegador;
  }

  it('funcionario de A pedindo por B recebe 404 (e o corpo nao vaza nada)', async () => {
    const orgA = await criarOrganizacao({ nome: 'Prefeitura A' });
    const orgB = await criarOrganizacao({ nome: 'Prefeitura B' });
    const navegador = await entrarComoAdmin('admin-a@exemplo.com', orgA.id);

    for (const caminho of [
      `/api/v1/organizations/${orgB.id}`,
      `/api/v1/organizations/${orgB.id}/members`,
      `/api/v1/organizations/${orgB.id}/neighborhoods`,
      `/api/v1/organizations/${orgB.id}/audit`,
    ]) {
      const resposta = await navegador.get(caminho);
      expect(resposta.status).toBe(404);
      expect(JSON.stringify(resposta.body)).not.toContain(orgB.id);
    }

    // O proprio tenant continua acessivel.
    expect((await navegador.get(`/api/v1/organizations/${orgA.id}`)).status).toBe(200);
  });

  it('organizationId no corpo nao troca o tenant (convite cai no tenant da sessao)', async () => {
    const orgA = await criarOrganizacao({ nome: 'Prefeitura A' });
    const orgB = await criarOrganizacao({ nome: 'Prefeitura B' });
    const navegador = await entrarComoAdmin('admin-a@exemplo.com', orgA.id);
    const convidado = await criarUsuario({ email: 'convidado@exemplo.com' });

    const resposta = await navegador.postComCsrf(`/api/v1/organizations/${orgA.id}/members`, {
      email: convidado.email,
      papel: 'OPERADOR',
      organizationId: orgB.id,
      tenantId: orgB.id,
    });

    expect(resposta.status).toBe(201);
    const vinculos = await bancoAdmin().membroOrganizacao.findMany({
      where: { usuarioId: convidado.id },
      select: { tenantId: true },
    });
    expect(vinculos).toEqual([{ tenantId: orgA.id }]);
  });

  it('URL com organizationId de outro tenant nao move o convite para ele', async () => {
    const orgA = await criarOrganizacao({ nome: 'Prefeitura A' });
    const orgB = await criarOrganizacao({ nome: 'Prefeitura B' });
    const navegador = await entrarComoAdmin('admin-a@exemplo.com', orgA.id);
    const convidado = await criarUsuario({ email: 'outro-convidado@exemplo.com' });

    const resposta = await navegador.postComCsrf(`/api/v1/organizations/${orgB.id}/members`, {
      email: convidado.email,
      papel: 'OPERADOR',
    });

    expect(resposta.status).toBe(404);
    expect(await bancoAdmin().membroOrganizacao.count()).toBe(1); // so o admin de A
  });

  it('organizacao inativa bloqueia o acesso (403)', async () => {
    const inativa = await criarOrganizacao({ nome: 'Prefeitura Inativa', status: 'INATIVA' });
    const usuario = await criarUsuario({ email: 'admin-inativa@exemplo.com' });
    await vincular(inativa.id, usuario.id, 'ADMINISTRADOR_MUNICIPAL');

    const navegador = new Navegador(app);
    await navegador.pegarCsrf();
    // `organization` e apenas a candidata de tenant: o vinculo e reconferido em
    // `membro_organizacao` e a organizacao INATIVA corta o login.
    const login = await navegador.postComCsrf('/api/v1/auth/login', {
      email: usuario.email,
      senha: usuario.senha,
      organization: inativa.id,
    });
    expect(login.status).toBe(403);
    expect(login.body.code).toBe('OrganizationInactive');

    // Sem sessao aberta, nenhuma rota municipal responde.
    expect((await navegador.get(`/api/v1/organizations/${inativa.id}/members`)).status).toBe(401);
  });

  it('rota municipal sem sessao responde 401 (fail-closed)', async () => {
    const org = await criarOrganizacao({});
    const navegador = new Navegador(app);
    const resposta = await navegador.get(`/api/v1/organizations/${org.id}/members`);
    expect(resposta.status).toBe(401);
  });

  it('usuario sem vinculo nao entra em rota municipal (403)', async () => {
    const org = await criarOrganizacao({});
    const usuario = await criarUsuario({ email: 'sem-vinculo@exemplo.com' });
    const navegador = new Navegador(app);
    await navegador.pegarCsrf();
    expect(
      (
        await navegador.postComCsrf('/api/v1/auth/login', {
          email: usuario.email,
          senha: usuario.senha,
        })
      ).status,
    ).toBe(200);

    expect((await navegador.get(`/api/v1/organizations/${org.id}`)).status).toBe(403);
    // Mas o perfil do proprio usuario continua disponivel.
    expect((await navegador.get('/api/v1/me')).status).toBe(200);
  });

  it('lista de membros nao expoe e-mail de ninguem (API_HTTP.md E6)', async () => {
    const org = await criarOrganizacao({ nome: 'Prefeitura Sem Email' });
    const navegador = await entrarComoAdmin('admin-sem-email@exemplo.com', org.id);

    const resposta = await navegador.get(`/api/v1/organizations/${org.id}/members`);
    expect(resposta.status).toBe(200);

    // A rota devolve a lista direto (array).
    const lista = resposta.body as Record<string, unknown>[];
    expect(Array.isArray(lista)).toBe(true);
    expect(lista.length).toBeGreaterThan(0);

    // Nem o campo, nem o valor em qualquer profundidade: e-mail nao sai da API.
    const texto = JSON.stringify(resposta.body);
    expect(texto).not.toContain('"email"');
    expect(texto).not.toContain('@exemplo.com');
    for (const membro of lista) {
      expect(membro).not.toHaveProperty('email');
      expect(membro).toHaveProperty('id');
      expect(membro.usuario).toEqual({ id: expect.any(String), nome: expect.any(String) });
    }
  });

  it('convite nao revela quem tem conta na plataforma (resposta uniforme)', async () => {
    const org = await criarOrganizacao({ nome: 'Prefeitura Convite' });
    await criarUsuario({ email: 'existe-convite@exemplo.com' });
    const navegador = await entrarComoAdmin('admin-convite@exemplo.com', org.id);

    const convidar = async (email: string) => {
      const resposta = await navegador.postComCsrf(`/api/v1/organizations/${org.id}/members`, {
        email,
        papel: 'OPERADOR',
      });
      return { status: resposta.status, corpo: resposta.body as Record<string, unknown> };
    };

    const semConta = await convidar('nao-existe-convite@exemplo.com');

    // Convite valido responde 201, mas o corpo nao repete o e-mail (E6).
    const comConta = await convidar('existe-convite@exemplo.com');
    expect(comConta.status).toBe(201);
    expect(JSON.stringify(comConta.corpo)).not.toContain('existe-convite@exemplo.com');

    // Quem convida nao descobre se o e-mail tem cadastro: a recusa e a mesma
    // para "sem conta" e para "ja e membro", com a mesma mensagem.
    expect(semConta.status).toBe(409);
    const repetido = await convidar('existe-convite@exemplo.com');
    expect(repetido.status).toBe(semConta.status);
    expect(repetido.corpo.message).toBe(semConta.corpo.message);
    expect(repetido.corpo.code).toBe(semConta.corpo.code);
    expect(JSON.stringify(semConta.corpo)).not.toContain('existe-convite@exemplo.com');
  });

  it('organizationId que nao e UUID na URL responde 404 (nunca contorna o vinculo)', async () => {
    const org = await criarOrganizacao({ nome: 'Prefeitura UUID' });
    const navegador = await entrarComoAdmin('admin-uuid@exemplo.com', org.id);

    // Segmento inventado: antes da correcao a comparacao da URL era pulada e a
    // API devolvia os dados do PROPRIO chamador com 200.
    for (const segmento of ['qualquer-coisa', 'abc', '123', `${org.id}x`, 'nao-e-uuid%20']) {
      const membros = await navegador.get(`/api/v1/organizations/${segmento}/members`);
      expect([segmento, membros.status]).toEqual([segmento, 404]);

      const convite = await navegador.postComCsrf(`/api/v1/organizations/${segmento}/members`, {
        email: 'convidado-uuid@exemplo.com',
        papel: 'OPERADOR',
      });
      expect([segmento, convite.status]).toEqual([segmento, 404]);
    }

    // E o UUID legitimo continua funcionando (nada de bloquear demais).
    expect((await navegador.get(`/api/v1/organizations/${org.id}/members`)).status).toBe(200);
  });

  it('papel insuficiente (operador) nao lista membros nem audita (403)', async () => {
    const org = await criarOrganizacao({});
    const usuario = await criarUsuario({ email: 'operador@exemplo.com' });
    await vincular(org.id, usuario.id, 'OPERADOR');
    const navegador = new Navegador(app);
    await navegador.pegarCsrf();
    await navegador.postComCsrf('/api/v1/auth/login', {
      email: usuario.email,
      senha: usuario.senha,
    });

    expect((await navegador.get(`/api/v1/organizations/${org.id}/members`)).status).toBe(403);
    expect((await navegador.get(`/api/v1/organizations/${org.id}/audit`)).status).toBe(403);
    // Rotas que o operador pode usar.
    expect((await navegador.get(`/api/v1/organizations/${org.id}/neighborhoods`)).status).toBe(200);
  });

  it('acao administrativa grava auditoria dentro da transacao, com o tenant do vinculo', async () => {
    const orgA = await criarOrganizacao({ nome: 'Prefeitura A' });
    const orgB = await criarOrganizacao({ nome: 'Prefeitura B' });
    const navegador = await entrarComoAdmin('admin-auditoria@exemplo.com', orgA.id);
    const convidado = await criarUsuario({ email: 'auditado@exemplo.com' });

    const convite = await navegador.postComCsrf(`/api/v1/organizations/${orgA.id}/members`, {
      email: convidado.email,
      papel: 'OPERADOR',
      // Tentativa de trocar o tenant pelo corpo: o vinculo manda.
      organizationId: orgB.id,
    });
    expect(convite.status).toBe(201);

    const registros = await bancoAdmin().auditoria.findMany({
      select: { tenantId: true, acao: true, entidade: true, usuarioId: true },
    });
    expect(registros).toHaveLength(1);
    expect(registros[0]).toMatchObject({
      tenantId: orgA.id,
      acao: 'MEMBRO_CONVIDADO',
      entidade: 'membro_organizacao',
    });
    expect(registros[0]?.tenantId).not.toBe(orgB.id);
  });

  it('lista publica de prefeituras so mostra ATIVA e nao exige sessao', async () => {
    const ativa = await criarOrganizacao({ nome: 'Ativa', status: 'ATIVA' });
    const inativa = await criarOrganizacao({ nome: 'Inativa', status: 'INATIVA' });
    const navegador = new Navegador(app);

    const resposta = await navegador.get('/api/v1/organizations/public');
    expect(resposta.status).toBe(200);
    const ids = (resposta.body as { id: string }[]).map((org) => org.id);
    expect(ids).toEqual([ativa.id]);
    expect(ids).not.toContain(inativa.id);
  });
});
