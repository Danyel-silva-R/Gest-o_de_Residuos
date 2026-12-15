import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { bancoAdmin, criarUsuario, fecharBancoAdmin, limparBanco } from './apoio/banco';
import { Navegador, subirAplicacao } from './apoio/cliente';
import { env } from '../src/common/config/env.instance';
import {
  ARMAZEM_DE_RECUPERACAO,
  ARMAZEM_DE_SESSAO,
  type ArmazemDeRecuperacao,
  type ArmazemDeSessao,
} from '../src/modules/auth/estado';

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

  it('csrf legivel pelo front (sem HttpOnly) e sid opaco (com HttpOnly)', async () => {
    const usuario = await criarUsuario({ email: 'cookies@exemplo.com' });
    const navegador = new Navegador(app);
    await navegador.pegarCsrf();

    const login = await navegador.postComCsrf('/api/v1/auth/login', {
      email: usuario.email,
      senha: usuario.senha,
    });
    const cookies = login.headers['set-cookie'] as unknown as string[];
    const csrf = cookies.find((cookie) => cookie.startsWith('csrf='));
    const sid = cookies.find((cookie) => cookie.startsWith('sid='));

    // Regressao de B4: o front precisa LER `csrf` para ecoar em X-CSRF-Token.
    expect(csrf).toBeDefined();
    expect(csrf).not.toContain('HttpOnly');
    expect(csrf).toContain('SameSite=Lax');
    expect(csrf).toContain('Path=/');
    expect(csrf).not.toContain('Secure');
    // O identificador de sessao continua opaco para o JavaScript.
    expect(sid).toBeDefined();
    expect(sid).toContain('HttpOnly');
    expect(sid).toContain('SameSite=Lax');
  });

  it('o cookie de sessao nao carrega o identificador guardado no armazem (B3)', async () => {
    const usuario = await criarUsuario({ email: 'hmac@exemplo.com' });
    const navegador = new Navegador(app);
    await navegador.pegarCsrf();
    await navegador.postComCsrf('/api/v1/auth/login', {
      email: usuario.email,
      senha: usuario.senha,
    });

    const cookie = navegador.cookie('sid') ?? '';
    const armazem = app.get<ArmazemDeSessao>(ARMAZEM_DE_SESSAO);

    // O valor do cookie e o HMAC do id, nunca o id em claro.
    expect(armazem.identificadores()).not.toContain(cookie);
    expect(cookie.length).toBeGreaterThan(20);
    // E continua valendo: a API reconhece a sessao pelo cookie assinado.
    expect((await navegador.get('/api/v1/me')).status).toBe(200);

    // Cookie inventado nao abre sessao (assinatura conferida com o segredo).
    const forjado = `forjado-${cookie.slice(0, 40)}`;
    const intruso = new Navegador(app);
    intruso.definirCookie('sid', forjado);
    expect((await intruso.get('/api/v1/me')).status).toBe(401);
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
    // Sem provedor de e-mail (P-03), a credencial NUNCA volta como `token`: em
    // producao/teste so o prazo; a unica excecao e `APP_ENV=dev` e ai o nome
    // denuncia o risco (`devToken`).
    expect(pedido.body).not.toHaveProperty('token');
    expect(pedido.body).not.toHaveProperty('devToken');
    expect(typeof (pedido.body as { expiraEm?: string }).expiraEm).toBe('string');

    // Sem e-mail nesta etapa, o teste de ponta a ponta pega o token no armazem
    // (fora de producao isso equivale ao que o e-mail entregaria ao usuario).
    const armazemRecuperacao = app.get<ArmazemDeRecuperacao>(ARMAZEM_DE_RECUPERACAO);
    const registros = armazemRecuperacao.identificadores();
    const token = registros[registros.length - 1] as string;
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

  it('em producao a recuperacao nunca devolve credencial no corpo', async () => {
    const usuario = await criarUsuario({ email: 'producao@exemplo.com' });
    const ambiente = env;
    const original = ambiente.appEnv;

    try {
      Object.assign(ambiente, { appEnv: 'producao' });
      const navegador = new Navegador(app);
      await navegador.pegarCsrf();
      const pedido = await navegador.postComCsrf('/api/v1/auth/password-reset', {
        email: usuario.email,
      });

      expect(pedido.status).toBe(201);
      expect(Object.keys(pedido.body).sort()).toEqual(['expiraEm']);
      expect(JSON.stringify(pedido.body)).not.toMatch(/token/i);
    } finally {
      Object.assign(ambiente, { appEnv: original });
    }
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
