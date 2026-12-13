import {
  ambiente,
  anonimo,
  banco,
  cliente,
  comCsrf,
  csrf,
  encerrar,
  post,
  prepararApp,
} from '../ajuda/http';
import { semearOrganizacao, type CenarioOrganizacao } from '../../src/db/seeds/dados-ficticios';
import { Bairro } from '../../src/db/entidades/bairro.entidade';
import { Organizacao } from '../../src/db/entidades/organizacao.entidade';
import { RecuperacaoSenha } from '../../src/db/entidades/recuperacao-senha.entidade';
import { Usuario } from '../../src/db/entidades/usuario.entidade';
import { gerarId, gerarToken } from '../../src/core/sessao/aleatorio';
import { gerarHashSenha } from '../../src/core/sessao/senha';
import { hashTokenRecuperacao } from '../../src/modulos/auth/auth.service';
import type { Origem } from '../../src/db/data-source';

/**
 * Integracao da etapa 01 contra PostgreSQL real (docker compose up -d db).
 * Cada criterio de aceite tem um "it" com a prova correspondente. Sem banco no
 * ar, o arquivo inteiro e pulado (nunca simulado com mock).
 */

jest.setTimeout(60_000);

let bancoNoAr = false;

beforeAll(async () => {
  bancoNoAr = (await prepararApp()).bancoNoAr;
});

afterAll(async () => {
  await encerrar();
});

const exigeBanco = () => expect(bancoNoAr).toBe(true);

async function cenario(nome: string, ativa = true): Promise<CenarioOrganizacao> {
  exigeBanco();
  const origem: Origem = { obter: () => banco() };
  return semearOrganizacao(origem, ambiente, `${nome} ${Date.now()}`, { ativa });
}

describe('critério 1: cadastro grava Argon2id e nenhuma resposta devolve senhaHash', () => {
  it('POST /auth/cadastro 201 sem senhaHash e com hash Argon2id no banco', async () => {
    const email = `novo-${gerarId()}@exemplo.test`;
    const resposta = await post(cliente(), '/api/v1/auth/cadastro', {
      nome: 'Cadastro Integracao',
      email,
      senha: 'senha-forte-123',
    });

    expect(resposta.status).toBe(201);
    expect(JSON.stringify(resposta.body)).not.toMatch(/senhaHash|argon2|cpf/i);
    const usuario = await banco().getRepository(Usuario).findOne({ where: { email } });
    expect(usuario?.senhaHash).toMatch(/^\$argon2id\$v=19\$/);
  });
});

describe('critério 2: cookie HttpOnly; logout e encerrar sessões invalidam o cookie antigo', () => {
  it('login devolve cookie HttpOnly SameSite=Lax e o logout invalida o token antigo', async () => {
    const org = await cenario('Integracao Logout');
    const alvo = cliente();
    const login = await post(alvo, '/api/v1/auth/login', {
      email: org.admin.email,
      senha: org.admin.senha,
    });

    expect(login.status).toBe(200);
    const cookies = (login.headers['set-cookie'] ?? []) as unknown as string[];
    const cookieSessao = cookies.find((c) => c.startsWith('sessao='));
    expect(cookieSessao).toBeDefined();
    expect(cookieSessao).toMatch(/HttpOnly/);
    expect(cookieSessao).toMatch(/SameSite=Lax/);

    await alvo.get('/api/v1/me').expect(200);
    expect((await post(alvo, '/api/v1/auth/logout', {})).status).toBe(204);

    // Reutiliza exatamente o cookie antigo: precisa ser recusado.
    await anonimo()
      .get('/api/v1/me')
      .set('Cookie', cookieSessao as string)
      .expect(401);
  });

  it('encerrar sessões revoga todas as sessões do usuário', async () => {
    const org = await cenario('Integracao Encerrar');
    const aba1 = cliente();
    const aba2 = cliente();
    const logins: string[] = [];
    for (const aba of [aba1, aba2]) {
      const resposta = await post(aba, '/api/v1/auth/login', {
        email: org.admin.email,
        senha: org.admin.senha,
      });
      expect(resposta.status).toBe(200);
      const cookies = (resposta.headers['set-cookie'] ?? []) as unknown as string[];
      logins.push(cookies.find((c) => c.startsWith('sessao=')) as string);
    }
    await aba1.get('/api/v1/me').expect(200);
    await aba2.get('/api/v1/me').expect(200);

    expect((await post(aba1, '/api/v1/auth/sessoes/encerramento', {})).status).toBe(204);

    await anonimo()
      .get('/api/v1/me')
      .set('Cookie', logins[0] as string)
      .expect(401);
    await anonimo()
      .get('/api/v1/me')
      .set('Cookie', logins[1] as string)
      .expect(401);
  });
});

describe('critério 3: 5 falhas bloqueiam; a 6ª responde 429 com Retry-After', () => {
  it('cinco 401 e depois 429 com Retry-After mesmo com a senha certa', async () => {
    exigeBanco();
    const email = `limite-${gerarId()}@exemplo.test`;
    await banco()
      .getRepository(Usuario)
      .insert({
        id: gerarId(),
        nome: 'Pessoa Limite',
        email,
        senhaHash: await gerarHashSenha('senha-certa-123', ambiente.argon2),
        situacao: 'ativo',
        versaoSessao: 0,
      });

    for (let i = 1; i <= 5; i += 1) {
      const falha = await post(cliente(), '/api/v1/auth/login', { email, senha: 'errada' });
      expect(falha.status).toBe(401);
    }
    const sexta = await post(cliente(), '/api/v1/auth/login', { email, senha: 'senha-certa-123' });

    expect(sexta.status).toBe(429);
    expect(sexta.body.code).toBe('LimiteExcedido');
    expect(Number(sexta.headers['retry-after'])).toBeGreaterThan(0);
  });
});

describe('critério 4: recuperação por token funciona uma vez e expira', () => {
  it('troca a senha uma vez, reuso responde 400, expirado responde 400 e sessões antigas caem', async () => {
    const org = await cenario('Integracao Recuperacao');
    const pedido = await post(cliente(), '/api/v1/auth/recuperacao', { email: org.admin.email });
    expect(pedido.status).toBe(202);
    expect(JSON.stringify(pedido.body)).not.toMatch(/token/i);

    // O HTTP nao devolve o token; o teste grava um token conhecido no lugar.
    const aberto = await banco()
      .getRepository(RecuperacaoSenha)
      .findOneOrFail({ where: { usuarioId: org.admin.usuarioId } });
    const token = gerarToken();
    await banco()
      .getRepository(RecuperacaoSenha)
      .update({ id: aberto.id }, { tokenHash: hashTokenRecuperacao(ambiente, token) });

    const troca = await post(cliente(), `/api/v1/auth/recuperacao/${token}`, {
      senha: 'senha-nova-456',
    });
    expect(troca.status).toBe(204);
    const reuso = await post(cliente(), `/api/v1/auth/recuperacao/${token}`, {
      senha: 'senha-outra-789',
    });
    expect(reuso.status).toBe(400);

    const loginAntigo = await post(cliente(), '/api/v1/auth/login', {
      email: org.admin.email,
      senha: org.admin.senha,
    });
    expect(loginAntigo.status).toBe(401);
    const loginNovo = await post(cliente(), '/api/v1/auth/login', {
      email: org.admin.email,
      senha: 'senha-nova-456',
    });
    expect(loginNovo.status).toBe(200);

    const expirado = gerarToken();
    await banco()
      .getRepository(RecuperacaoSenha)
      .insert({
        id: gerarId(),
        usuarioId: org.admin.usuarioId,
        tokenHash: hashTokenRecuperacao(ambiente, expirado),
        expiraEm: new Date(Date.now() - 60_000),
      });
    const respostaExpirada = await post(cliente(), `/api/v1/auth/recuperacao/${expirado}`, {
      senha: 'senha-outra-000',
    });
    expect(respostaExpirada.status).toBe(400);
  });
});

describe('critério 5: POST sem X-CSRF-Token válido responde 403 e não grava', () => {
  it('sem cabeçalho, com cabeçalho errado e com token reutilizado: 403 e nenhum usuário', async () => {
    exigeBanco();
    const emailBloqueado = `csrf-${gerarId()}@exemplo.test`;
    const email = `csrf-${gerarId()}@exemplo.test`;
    const alvo = cliente();
    const par = await csrf(alvo);

    const semCabecalho = await alvo
      .post('/api/v1/auth/cadastro')
      .send({ nome: 'Sem Csrf', email: emailBloqueado, senha: 'senha-forte-123' });
    expect(semCabecalho.status).toBe(403);
    expect(semCabecalho.body.code).toBe('CsrfInvalido');
    const errado = await alvo
      .post('/api/v1/auth/cadastro')
      .set('X-CSRF-Token', 'token-errado')
      .set('Cookie', `csrf=${par.cookie}`)
      .send({ nome: 'Sem Csrf', email: emailBloqueado, senha: 'senha-forte-123' });
    expect(errado.status).toBe(403);

    const usado = await comCsrf(alvo, 'post', '/api/v1/auth/cadastro', {
      nome: 'Com Csrf',
      email,
      senha: 'senha-forte-123',
    }).then(async (envio) => ({ status: (await envio.resposta).status, csrf: envio.csrf }));
    expect(usado.status).toBe(201);
    // O mesmo token (ja consumido) nao serve de novo: uso unico.
    const repetido = await anonimo()
      .post('/api/v1/auth/cadastro')
      .set('X-CSRF-Token', usado.csrf.cabecalho)
      .set('Cookie', `csrf=${usado.csrf.cookie}`)
      .send({ nome: 'Reuso', email: emailBloqueado, senha: 'senha-forte-123' });
    expect(repetido.status).toBe(403);

    // O cadastro barrado pelo CSRF nao pode ter gravado nada.
    expect(
      await banco()
        .getRepository(Usuario)
        .findOne({ where: { email: emailBloqueado } }),
    ).toBeNull();
  });
});

describe('critério 6: usuário de A com cookie da B recebe 404, nunca dados da B', () => {
  it('URL de B na gestão e /me com organização sem vínculo responde 404', async () => {
    const a = await cenario('Integracao Tenant A');
    const b = await cenario('Integracao Tenant B');

    const deB = cliente();
    await post(deB, '/api/v1/auth/login', { email: b.operador.email, senha: b.operador.senha });

    const bairrosDeA = await deB.get(
      `/api/v1/organizacoes/${a.organizacaoId}/bairros/administrativos`,
    );
    expect(bairrosDeA.status).toBe(404);
    expect(JSON.stringify(bairrosDeA.body)).not.toContain(a.bairros[0]?.id);

    const meDeA = await deB.get(`/api/v1/me?organizacaoId=${a.organizacaoId}`);
    expect(meDeA.status).toBe(404);
    expect(JSON.stringify(meDeA.body)).not.toContain(a.organizacaoId);

    const semVinculo = cliente();
    const email = `semvinculo-${gerarId()}@exemplo.test`;
    await post(semVinculo, '/api/v1/auth/cadastro', {
      nome: 'Sem Vinculo',
      email,
      senha: 'senha-forte-123',
    });
    const meSemVinculo = await semVinculo.get(`/api/v1/me?organizacaoId=${b.organizacaoId}`);
    expect(meSemVinculo.status).toBe(404);
    expect(JSON.stringify(meSemVinculo.body)).not.toContain(b.bairros[0]?.id);

    // O próprio /me (sem organizacaoId) continua funcionando para quem tem vínculo.
    const proprio = await deB.get('/api/v1/me');
    expect(proprio.status).toBe(200);
    expect(proprio.body.vinculos[0].organizacaoId).toBe(b.organizacaoId);
  });
});

describe('critério 7: bairros — leitura pública só de organização ativa; escrita por administrador', () => {
  it('inativa responde 404 na leitura pública', async () => {
    const inativa = await cenario('Integracao Inativa', false);
    const resposta = await anonimo().get(`/api/v1/organizacoes/${inativa.organizacaoId}/bairros`);
    expect(resposta.status).toBe(404);
  });

  it('ativa: leitura 200; operador 403 sem gravar; administrador 201; inativa corta login e leitura', async () => {
    const org = await cenario('Integracao Bairros');
    const publico = await anonimo().get(`/api/v1/organizacoes/${org.organizacaoId}/bairros`);
    expect(publico.status).toBe(200);
    expect(publico.body.dados).toHaveLength(org.bairros.length);

    const operador = cliente();
    await post(operador, '/api/v1/auth/login', {
      email: org.operador.email,
      senha: org.operador.senha,
    });
    const negado = await post(operador, `/api/v1/organizacoes/${org.organizacaoId}/bairros`, {
      nome: 'Bairro Do Operador',
    });
    expect(negado.status).toBe(403);
    expect(
      await banco()
        .getRepository(Bairro)
        .count({ where: { organizacaoId: org.organizacaoId } }),
    ).toBe(org.bairros.length);

    const admin = cliente();
    await post(admin, '/api/v1/auth/login', {
      email: org.admin.email,
      senha: org.admin.senha,
    });
    const criado = await post(admin, `/api/v1/organizacoes/${org.organizacaoId}/bairros`, {
      nome: 'Vila Nova',
    });
    expect(criado.status).toBe(201);
    expect(criado.body.slug).toBe('vila-nova');
    const lista = await admin.get(
      `/api/v1/organizacoes/${org.organizacaoId}/bairros/administrativos`,
    );
    expect(lista.body.dados).toHaveLength(org.bairros.length + 1);

    await banco().getRepository(Organizacao).update({ id: org.organizacaoId }, { ativa: false });
    const leituraInativa = await anonimo().get(`/api/v1/organizacoes/${org.organizacaoId}/bairros`);
    expect(leituraInativa.status).toBe(404);
  });
});
