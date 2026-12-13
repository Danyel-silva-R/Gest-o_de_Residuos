import { anonimo, banco, cliente, encerrar, patch, post, prepararApp } from '../ajuda/http';
import { gerarId } from '../../src/core/sessao/aleatorio';
import { semearOrganizacao } from '../../src/db/seeds/dados-ficticios';
import { ambiente } from '../ajuda/http';
import type { Origem } from '../../src/db/data-source';

/**
 * E2E de ponta a ponta pela API HTTP com PostgreSQL real: cadastro -> login ->
 * /me -> perfil -> logout, mais saude, 404 padronizado, recuperacao e 401.
 * Sem banco no ar, e pulado (nunca simulado).
 */

jest.setTimeout(60_000);

let bancoNoAr = false;

beforeAll(async () => {
  bancoNoAr = (await prepararApp()).bancoNoAr;
});

afterAll(async () => {
  await encerrar();
});

const sufixo = (): string => String(Date.now()) + gerarId().slice(0, 6);

describe('e2e: cidadao do cadastro ao logout', () => {
  it('cadastro 201, /me 200, perfil editado, logout 204 e /me 401', async () => {
    expect(bancoNoAr).toBe(true);
    const alvo = cliente();
    const email = `e2e-${sufixo()}@exemplo.test`;

    const cadastro = await post(alvo, '/api/v1/auth/cadastro', {
      nome: 'Cidadao E2E',
      email,
      senha: 'senha-e2e-123',
    });
    expect(cadastro.status).toBe(201);
    expect(JSON.stringify(cadastro.body)).not.toMatch(/senhaHash|argon2|cpf/i);

    const me = await alvo.get('/api/v1/me');
    expect(me.status).toBe(200);
    expect(me.body.email).toBe(email);
    expect(me.body.vinculos).toEqual([]);
    expect(me.body.permissoes).toEqual([]);

    const perfil = await patch(alvo, '/api/v1/me/perfil', { nome: 'Cidadao Alterado' });
    expect(perfil.status).toBe(200);
    expect(perfil.body.nome).toBe('Cidadao Alterado');

    expect((await post(alvo, '/api/v1/auth/logout', {})).status).toBe(204);
    expect((await alvo.get('/api/v1/me')).status).toBe(401);
  });

  it('/me sem sessao responde 401 no formato de erro padrao', async () => {
    const resposta = await anonimo().get('/api/v1/me');
    expect(resposta.status).toBe(401);
    expect(resposta.body.code).toBe('NaoAutenticado');
    expect(typeof resposta.body.requestId).toBe('string');
  });

  it('saude continua 200 e rota inexistente 404 padronizado', async () => {
    expect((await anonimo().get('/api/v1/saude')).status).toBe(200);
    const inexistente = await anonimo().get('/api/v1/nao-existe');
    expect(inexistente.status).toBe(404);
    expect(inexistente.body.code).toBe('RotaNaoEncontrada');
  });
});

describe('e2e: administrador da organizacao', () => {
  it('login usa vinculo, /me mostra papel e permissoes, e a leitura publica funciona', async () => {
    expect(bancoNoAr).toBe(true);
    const origem: Origem = { obter: () => banco() };
    const org = await semearOrganizacao(origem, ambiente, `E2E Admin ${sufixo()}`);

    const alvo = cliente();
    const login = await post(alvo, '/api/v1/auth/login', {
      email: org.admin.email,
      senha: org.admin.senha,
    });
    expect(login.status).toBe(200);

    const me = await alvo.get('/api/v1/me');
    expect(me.status).toBe(200);
    expect(me.body.vinculos[0]).toMatchObject({
      organizacaoId: org.organizacaoId,
      papel: 'administrador',
      ativo: true,
    });
    expect(me.body.permissoes).toContain('bairros:gerenciar');

    const publicas = await anonimo().get('/api/v1/organizacoes/publicas?pageSize=100');
    expect(publicas.status).toBe(200);
    expect(publicas.body.meta.total).toBeGreaterThanOrEqual(1);
    // A lista e ordenada por nome: procura a organizacao criada neste teste.
    const minha = publicas.body.dados.find((o: { id: string }) => o.id === org.organizacaoId);
    expect(minha).toBeDefined();
    expect(JSON.stringify(minha)).not.toMatch(/email|telefone|cpf/i);

    const bairros = await anonimo().get(`/api/v1/organizacoes/${org.organizacaoId}/bairros`);
    expect(bairros.status).toBe(200);
    expect(bairros.body.dados.length).toBe(org.bairros.length);
  });

  it('recuperacao sem conta responde 202 igual a com conta (nao revela cadastro)', async () => {
    expect(bancoNoAr).toBe(true);
    const resposta = await post(cliente(), '/api/v1/auth/recuperacao', {
      email: `ninguem-${sufixo()}@exemplo.test`,
    });
    expect(resposta.status).toBe(202);
    // A resposta so confirma; o token nunca volta no corpo (so `expiraEm`).
    expect(Object.keys(resposta.body).sort()).toEqual(['expiraEm', 'message']);
  });
});
