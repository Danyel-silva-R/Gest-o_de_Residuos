import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { bancoAdmin, criarUsuario, fecharBancoAdmin, limparBanco } from './apoio/banco';
import { Navegador, subirAplicacao } from './apoio/cliente';
import { ARMAZEM_DE_RECUPERACAO, type ArmazemDeRecuperacao } from '../src/modules/auth/estado';

describe('auth (e2e)', () => {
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

  it('recusa POST sem X-CSRF-Token (403) e nao grava nada', async () => {
    const navegador = new Navegador(app);
    await navegador.pegarCsrf();

    const resposta = await navegador.post('/api/v1/auth/register', {
      nome: 'Sem Csrf',
      email: 'sem-csrf@exemplo.com',
      senha: 'Senha@123',
    });

    expect(resposta.status).toBe(403);
    expect(resposta.body.code).toBe('CsrfInvalid');
    expect(await bancoAdmin().usuario.count()).toBe(0);
  });

  it('cadastra com Argon2id e nunca devolve o hash', async () => {
    const navegador = new Navegador(app);
    await navegador.pegarCsrf();

    const resposta = await navegador.postComCsrf('/api/v1/auth/register', {
      nome: 'Cidadao Teste',
      email: 'cidadao@exemplo.com',
      senha: 'Senha@123',
    });

    expect(resposta.status).toBe(201);
    expect(JSON.stringify(resposta.body)).not.toContain('argon2');
    expect(resposta.body).toMatchObject({ email: 'cidadao@exemplo.com' });

    const usuario = await bancoAdmin().usuario.findUnique({
      where: { email: 'cidadao@exemplo.com' },
      select: { senhaHash: true },
    });
    expect(usuario?.senhaHash.startsWith('$argon2id$v=19$')).toBe(true);
  });

  it('login emite cookie HttpOnly (sem Secure fora de producao) e abre sessao', async () => {
    const usuario = await criarUsuario({ email: 'login@exemplo.com' });
    const navegador = new Navegador(app);
    await navegador.pegarCsrf();

    const resposta = await navegador.postComCsrf('/api/v1/auth/login', {
      email: usuario.email,
      senha: usuario.senha,
    });

    expect(resposta.status).toBe(200);
    const cookies = resposta.headers['set-cookie'] as unknown as string[];
    const sessao = cookies.find((cookie) => cookie.startsWith('sid='));
    expect(sessao).toContain('HttpOnly');
    expect(sessao).toContain('SameSite=Lax');
    expect(sessao).not.toContain('Secure');
    expect(navegador.cookie('sid')).toBeTruthy();
    expect(resposta.body.usuario).not.toHaveProperty('senhaHash');
  });

  it('logout invalida a sessao anterior', async () => {
    const usuario = await criarUsuario({ email: 'logout@exemplo.com' });
    const navegador = new Navegador(app);
    await navegador.pegarCsrf();
    await navegador.postComCsrf('/api/v1/auth/login', {
      email: usuario.email,
      senha: usuario.senha,
    });
    expect((await navegador.get('/api/v1/me')).status).toBe(200);

    const tokenAntigo = navegador.cookie('sid');
    const saida = await navegador.postComCsrf('/api/v1/auth/logout');
    expect(saida.status).toBe(200);

    // Cookie antigo (replay) nao abre mais sessao.
    const replay = await navegador.get('/api/v1/me');
    expect(replay.status).toBe(401);
    expect(tokenAntigo).toBeTruthy();
  });

  it('bloqueia a sexta tentativa com 429 e Retry-After', async () => {
    const usuario = await criarUsuario({ email: 'forca-bruta@exemplo.com' });
    const navegador = new Navegador(app);
    await navegador.pegarCsrf();

    for (let tentativa = 0; tentativa < 5; tentativa += 1) {
      const falha = await navegador.postComCsrf('/api/v1/auth/login', {
        email: usuario.email,
        senha: 'senha-errada',
      });
      expect(falha.status).toBe(401);
    }

    const bloqueada = await navegador.postComCsrf('/api/v1/auth/login', {
      email: usuario.email,
      senha: usuario.senha,
    });
    expect(bloqueada.status).toBe(429);
    expect(Number(bloqueada.headers['retry-after'])).toBeGreaterThan(0);
  });

  it('token de recuperacao funciona uma vez e a reutilizacao da 400', async () => {
    const usuario = await criarUsuario({ email: 'recupera@exemplo.com' });
    const navegador = new Navegador(app);
    await navegador.pegarCsrf();

    const pedido = await navegador.postComCsrf('/api/v1/auth/password-reset', {
      email: usuario.email,
    });
    expect(pedido.status).toBe(201);
    const token = (pedido.body as { token?: string }).token;
    expect(typeof token).toBe('string');

    const confirmacao = await navegador.postComCsrf('/api/v1/auth/password-reset/confirm', {
      token,
      senha: 'NovaSenha@456',
    });
    expect(confirmacao.status).toBe(201);

    const reuso = await navegador.postComCsrf('/api/v1/auth/password-reset/confirm', {
      token,
      senha: 'OutraSenha@789',
    });
    expect(reuso.status).toBe(400);
    expect(reuso.body.code).toBe('ResetTokenInvalid');
  });

  it('token de recuperacao expirado da 400', async () => {
    const usuario = await criarUsuario({ email: 'expirado@exemplo.com' });
    const armazem = app.get<ArmazemDeRecuperacao>(ARMAZEM_DE_RECUPERACAO);
    // Cria o registro ja vencido: prova o TTL sem esperar 30 minutos.
    const registro = await armazem.criar(usuario.id, -1000);

    const navegador = new Navegador(app);
    await navegador.pegarCsrf();
    const resposta = await navegador.postComCsrf('/api/v1/auth/password-reset/confirm', {
      token: registro.token,
      senha: 'NovaSenha@456',
    });

    expect(resposta.status).toBe(400);
    expect(resposta.body.code).toBe('ResetTokenInvalid');
  });

  it('recusa e-mail duplicado no cadastro', async () => {
    await criarUsuario({ email: 'duplicado@exemplo.com' });
    const navegador = new Navegador(app);
    await navegador.pegarCsrf();

    const resposta = await navegador.postComCsrf('/api/v1/auth/register', {
      nome: 'Outro Nome',
      email: 'duplicado@exemplo.com',
      senha: 'Senha@123',
    });

    expect(resposta.status).toBe(409);
  });
});
