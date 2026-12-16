import 'reflect-metadata';
import fs from 'node:fs';
import path from 'node:path';
import type { INestApplication } from '@nestjs/common';
import {
  bancoAdmin,
  criarUsuario,
  fecharBancoAdmin,
  limparArmazens,
  limparBanco,
} from './apoio/banco';
import { Navegador, subirAplicacao } from './apoio/cliente';
import { lerTokenEntregue } from './apoio/recuperacao';
import { CADASTROS_POR_IP } from '../src/modules/auth/limite-de-cadastro';
import { ARMAZEM_DE_TENTATIVAS, type ArmazemDeTentativas } from '../src/modules/auth/estado';
import { MAX_SESSOES_POR_USUARIO } from '../src/modules/auth/estado';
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
    // Contadores de throttle: cada teste começa com o mapa vazio.
    await limparArmazens(app);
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

  it('recusa cookie CSRF forjado (assinatura HMAC conferida) e aceita o legitimo', async () => {
    // Cookie e cabecalho iguais, mas o valor nao tem a tag HMAC do servidor:
    // antes do C2 essa injecao passava no double-submit.
    const forjado = 'a'.repeat(43);
    const navegador = new Navegador(app);
    navegador.definirCookie('csrf', forjado);

    const resposta = await navegador.post(
      '/api/v1/auth/register',
      { nome: 'Forjado', email: 'forjado@exemplo.com', senha: 'Senha@123' },
      { 'X-CSRF-Token': forjado },
    );

    expect(resposta.status).toBe(403);
    expect(resposta.body.code).toBe('CsrfInvalid');
    expect(await bancoAdmin().usuario.count()).toBe(0);

    // O cookie emitido pelo servidor continua valendo.
    const legitimo = new Navegador(app);
    await legitimo.pegarCsrf();
    const sucesso = await legitimo.postComCsrf('/api/v1/auth/register', {
      nome: 'Legitimo',
      email: 'legitimo@exemplo.com',
      senha: 'Senha@123',
    });
    expect(sucesso.status).toBe(201);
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

  it('cadastro tem cota por IP (cada um custa um Argon2id)', async () => {
    const ip = '198.51.100.40';
    const cadastrar = async (indice: number) => {
      const navegador = new Navegador(app, ip);
      await navegador.pegarCsrf();
      return navegador.postComCsrf('/api/v1/auth/register', {
        nome: `Cidadao ${indice}`,
        email: `cota${indice}@exemplo.com`,
        senha: 'Senha@123',
      });
    };

    for (let indice = 0; indice < CADASTROS_POR_IP; indice += 1) {
      expect((await cadastrar(indice)).status).toBe(201);
    }

    // O sexto cadastro do mesmo IP cai antes de gastar CPU.
    const excedente = await cadastrar(CADASTROS_POR_IP);
    expect(excedente.status).toBe(429);
    expect(Number(excedente.headers['retry-after'])).toBeGreaterThan(0);

    // O usuario do cadastro recusado nao existe.
    const criado = await bancoAdmin().usuario.findUnique({
      where: { email: `cota${CADASTROS_POR_IP}@exemplo.com` },
      select: { id: true },
    });
    expect(criado).toBeNull();
  });

  it('corpo invalido nao consome a cota de cadastro do IP (R5)', async () => {
    const ip = '198.51.100.41';
    const navegador = new Navegador(app, ip);
    await navegador.pegarCsrf();

    // Cinco corpos que nem chegam ao Argon2id: a validacao recusa antes.
    for (let indice = 0; indice < CADASTROS_POR_IP + 1; indice += 1) {
      const invalido = await navegador.postComCsrf('/api/v1/auth/register', {
        nome: 'Sem email',
      });
      expect(invalido.status).toBe(400);
    }

    // A cota continua inteira: quem digitou errado cinco vezes ainda consegue
    // se cadastrar (antes, o 400 consumia a vaga e o 6o gerava 429).
    const valido = await navegador.postComCsrf('/api/v1/auth/register', {
      nome: 'Cidadao do IP compartilhado',
      email: 'cota-invalida@exemplo.com',
      senha: 'Senha@123',
    });
    expect(valido.status).toBe(201);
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

  it('com COOKIE_SEGURO os cookies ganham Secure e o prefixo __Host- (C9)', async () => {
    const usuario = await criarUsuario({ email: 'seguro@exemplo.com' });
    const original = env.cookieSeguro;

    try {
      // Em homologacao HTTPS o cookie sai Secure mesmo sem ser producao: o
      // esquema manda, o nome do ambiente nao. O CSRF e double-submit: o nome
      // do cookie muda junto, entao o navegador de teste le `__Host-csrf`.
      Object.assign(env, { cookieSeguro: true });

      const navegador = new Navegador(app, '198.51.100.90');
      await navegador.pegarCsrf();
      const tokenCsrf = navegador.cookie('__Host-csrf');
      expect(tokenCsrf).toBeTruthy();

      const resposta = await navegador.post('/api/v1/auth/login', {
        email: usuario.email,
        senha: usuario.senha,
      });
      expect(resposta.status).toBe(403); // sem X-CSRF-Token: nada de sessao

      const login = await navegador.post(
        '/api/v1/auth/login',
        { email: usuario.email, senha: usuario.senha },
        { 'X-CSRF-Token': tokenCsrf ?? '' },
      );

      expect(login.status).toBe(200);
      const cookies = login.headers['set-cookie'] as unknown as string[];
      for (const nome of ['__Host-sid', '__Host-csrf']) {
        const cookie = cookies.find((item) => item.startsWith(`${nome}=`));
        expect(cookie).toBeDefined();
        expect(cookie).toContain('Secure');
        expect(cookie).not.toContain('Domain=');
        expect(cookie).toContain('Path=/');
      }
    } finally {
      Object.assign(env, { cookieSeguro: original });
    }
  });

  it('com TRUST_PROXY_HOPS=0 o X-Forwarded-For forjado nao muda a chave do throttle (R2)', async () => {
    const armazem = app.get<ArmazemDeTentativas>(ARMAZEM_DE_TENTATIVAS);
    const original = env.trustProxyHops;

    try {
      // Sem proxy confiavel configurado: o cabecalho e ruido do cliente.
      Object.assign(env, { trustProxyHops: 0 });

      // Cada tentativa forja um IP DIFERENTE no cabecalho; se ele valesse, o
      // atacante rodaria a chave a cada pedido e escaparia do limite.
      for (let tentativa = 0; tentativa < env.loginMaxTentativas; tentativa += 1) {
        const navegador = new Navegador(app, `10.0.0.${tentativa + 1}`);
        await navegador.pegarCsrf();
        const falha = await navegador.postComCsrf('/api/v1/auth/login', {
          email: 'ip-forjado@exemplo.com',
          senha: 'senha-errada',
        });
        expect(falha.status).toBe(401);
      }

      // Todas as falhas caíram na chave do SOCKET, nenhuma na do cabecalho.
      const chaves = [...(armazem as unknown as { itens: Map<string, unknown> }).itens.keys()];
      const deIp = chaves.filter((chave) => chave.startsWith('ip:'));
      expect(deIp.length).toBe(1);
      expect(deIp[0]?.startsWith('ip:10.0.0.')).toBe(false);

      // E a proxima tentativa, com outro cabecalho inventado, ja esta bloqueada.
      const outro = new Navegador(app, '10.0.0.99');
      await outro.pegarCsrf();
      const bloqueada = await outro.postComCsrf('/api/v1/auth/login', {
        email: 'ip-forjado2@exemplo.com',
        senha: 'senha-errada',
      });
      expect(bloqueada.status).toBe(429);
      expect(Number(bloqueada.headers['retry-after'])).toBeGreaterThan(0);
    } finally {
      Object.assign(env, { trustProxyHops: original });
    }
  });

  it('ler a sessao e O(1): nao varre todas as sessoes vivas (R3)', async () => {
    const armazem = app.get<ArmazemDeSessao>(ARMAZEM_DE_SESSAO);
    const usuario = await criarUsuario({ email: 'muitas-sessoes@exemplo.com' });

    const primeira = new Navegador(app, '198.51.100.50');
    await primeira.pegarCsrf();
    await primeira.postComCsrf('/api/v1/auth/login', {
      email: usuario.email,
      senha: usuario.senha,
    });

    // "Login bem-sucedido nao e limitado": centenas de sessoes vivas no armazem
    // (uma por usuario, para nao esbarrar no teto por usuario do R3).
    for (let indice = 0; indice < 300; indice += 1) {
      await armazem.criar(`usuario-${indice}`, 3_600_000, null);
    }

    // O armazem conta os `get` e as leituras da lista de identificadores: a
    // versao antiga listava TODAS as sessoes e assinava cada uma por requisicao.
    // Instrumenta o proprio Map: uma leitura por chave aparece aqui.
    const itens = (armazem as unknown as { itens: { identificadores(): string[] } }).itens;
    const listagens = jest.spyOn(itens, 'identificadores');

    try {
      const resposta = await primeira.get('/api/v1/me');
      expect(resposta.status).toBe(200);
    } finally {
      // Nenhuma listagem das sessoes vivas: o cookie identifica a chave direto.
      expect(listagens).not.toHaveBeenCalled();
      listagens.mockRestore();
    }
  });

  it('login repetido nao acumula sessoes sem teto por usuario (R3)', async () => {
    const armazem = app.get<ArmazemDeSessao>(ARMAZEM_DE_SESSAO);
    const usuario = await criarUsuario({ email: 'teto-sessoes@exemplo.com' });

    for (let indice = 0; indice < MAX_SESSOES_POR_USUARIO + 5; indice += 1) {
      const navegador = new Navegador(app, `203.0.113.${indice + 1}`);
      await navegador.pegarCsrf();
      const resposta = await navegador.postComCsrf('/api/v1/auth/login', {
        email: usuario.email,
        senha: usuario.senha,
      });
      expect(resposta.status).toBe(200);
    }

    // Teto por usuario: a sessao mais antiga sai, a mais nova vale.
    const vivas = await armazem.sessoesDoUsuario(usuario.id);
    expect(vivas.length).toBe(MAX_SESSOES_POR_USUARIO);

    const ultima = new Navegador(app, '203.0.113.250');
    await ultima.pegarCsrf();
    await ultima.postComCsrf('/api/v1/auth/login', {
      email: usuario.email,
      senha: usuario.senha,
    });
    expect((await ultima.get('/api/v1/me')).status).toBe(200);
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

  it('throttle por (e-mail, IP) e global por IP conta mesmo com e-mails rotativos', async () => {
    const ip = '203.0.113.77';

    // E-mails DIFERENTES do mesmo IP: cada um tem contador de conta proprio,
    // mas o contador do IP soma todos — o credential stuffing para no limite
    // (o mesmo `LOGIN_MAX_TENTATIVAS` da conta: e-mail rotativo nao ganha folga).
    const limite = env.loginMaxTentativas;
    const rotativos = Array.from({ length: limite }, (_, indice) => {
      return `rotativo${indice}@exemplo.com`;
    });
    for (const email of rotativos) {
      const navegador = new Navegador(app, ip);
      await navegador.pegarCsrf();
      const falha = await navegador.postComCsrf('/api/v1/auth/login', {
        email,
        senha: 'senha-errada',
      });
      expect(falha.status).toBe(401);
    }

    // O endereco inteiro cai, mesmo com um e-mail novo e a senha certa.
    const sexta = new Navegador(app, ip);
    await sexta.pegarCsrf();
    const bloqueada = await sexta.postComCsrf('/api/v1/auth/login', {
      email: 'novo@exemplo.com',
      senha: 'Senha@123',
    });
    expect(bloqueada.status).toBe(429);
    expect(Number(bloqueada.headers['retry-after'])).toBeGreaterThan(0);

    // Outra conta, outro IP: continua entrando (o bloqueio e do atacante, nao
    // da API). Uma conta legitima de outro endereco nunca e atingida.
    const outraConta = await criarUsuario({ email: 'segura@exemplo.com' });
    const outroIp = new Navegador(app, '198.51.100.20');
    await outroIp.pegarCsrf();
    const legitimo = await outroIp.postComCsrf('/api/v1/auth/login', {
      email: outraConta.email,
      senha: outraConta.senha,
    });
    expect(legitimo.status).toBe(200);
  });

  it('cinco falhas na mesma conta derrubam a sexta, mesmo de outro IP', async () => {
    const usuario = await criarUsuario({ email: 'travada@exemplo.com' });

    for (let tentativa = 0; tentativa < 5; tentativa += 1) {
      const navegador = new Navegador(app, `198.51.100.${10 + tentativa}`);
      await navegador.pegarCsrf();
      const falha = await navegador.postComCsrf('/api/v1/auth/login', {
        email: usuario.email,
        senha: 'senha-errada',
      });
      expect(falha.status).toBe(401);
    }

    // Mesma conta, IP novo: o contador por conta nao deixa passar.
    const outroIp = new Navegador(app, '198.51.100.99');
    await outroIp.pegarCsrf();
    const bloqueada = await outroIp.postComCsrf('/api/v1/auth/login', {
      email: usuario.email,
      senha: usuario.senha,
    });
    expect(bloqueada.status).toBe(429);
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

    // A entrega em arquivo existe so em `dev` (P-03); fora dele nada e escrito
    // e o token so iria pelo provedor de e-mail. O teste assume `dev` e o fluxo
    // real: pedir, ler o arquivo entregue, confirmar, e reutilizar.
    const original = env.appEnv;
    Object.assign(env, { appEnv: 'dev' });
    let token: string;
    try {
      const pedido = await navegador.postComCsrf('/api/v1/auth/password-reset', {
        email: usuario.email,
      });
      expect(pedido.status).toBe(201);
      // C1: a resposta NUNCA carrega a credencial, em ambiente nenhum.
      expect(Object.keys(pedido.body).sort()).toEqual(['expiraEm']);
      expect(JSON.stringify(pedido.body)).not.toMatch(/token/i);

      token = lerTokenEntregue(usuario.email);
      expect(typeof token).toBe('string');
    } finally {
      Object.assign(env, { appEnv: original });
    }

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

      // Remove qualquer entrega anterior: em producao nada pode ser escrito.
      const pasta = path.join(process.cwd(), 'tmp', 'recuperacao');
      if (fs.existsSync(pasta)) {
        for (const arquivo of fs.readdirSync(pasta)) {
          fs.rmSync(path.join(pasta, arquivo), { force: true });
        }
      }

      const pedido = await navegador.postComCsrf('/api/v1/auth/password-reset', {
        email: usuario.email,
      });

      expect(pedido.status).toBe(201);
      expect(Object.keys(pedido.body).sort()).toEqual(['expiraEm']);
      expect(JSON.stringify(pedido.body)).not.toMatch(/token/i);
      expect(fs.existsSync(pasta) ? fs.readdirSync(pasta) : []).toEqual([]);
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

  it('login nao revela se o e-mail existe (mesma resposta, mesmo tempo)', async () => {
    const existente = await criarUsuario({ email: 'existe@exemplo.com' });
    const desconhecido = 'nao-existe@exemplo.com';

    // Uma rodada: devolve a resposta e o tempo total do pedido (Argon2id
    // incluso). Cada rodada usa um IP proprio para nao encostar no throttle.
    const tentar = async (email: string, rodada: number) => {
      const navegador = new Navegador(
        app,
        `198.51.100.${60 + rodada * 2 + (email === desconhecido ? 1 : 0)}`,
      );
      await navegador.pegarCsrf();
      const inicio = process.hrtime.bigint();
      const resposta = await navegador.postComCsrf('/api/v1/auth/login', {
        email,
        senha: 'Enganosa@123',
      });
      const ms = Number(process.hrtime.bigint() - inicio) / 1e6;
      return { resposta, ms };
    };

    const comConta = await tentar(existente.email, 0);
    const semConta = await tentar(desconhecido, 0);

    // Codigo, mensagem e campos identicos: nada distingue as duas respostas.
    expect(semConta.resposta.status).toBe(comConta.resposta.status);
    expect(semConta.resposta.status).toBe(401);
    expect(Object.keys(semConta.resposta.body).sort()).toEqual(
      Object.keys(comConta.resposta.body).sort(),
    );
    expect(semConta.resposta.body.message).toBe(comConta.resposta.body.message);

    // Sem oraculo de tempo: e-mail desconhecido tambem paga o Argon2id. Uma
    // medida unica varia com GC/JIT e com a maquina sob carga, entao a prova e
    // por mediana de varias rodadas. A faixa e larga de proposito: ela exclui
    // "pulou o hash" (o Argon2id e a maior parte do pedido), nao 5 ms de ruido.
    const mediana = async (email: string): Promise<number> => {
      const amostras: number[] = [];
      for (let rodada = 1; rodada <= 5; rodada += 1) {
        amostras.push((await tentar(email, rodada)).ms);
      }
      amostras.sort((a, b) => a - b);
      return amostras[Math.floor(amostras.length / 2)] ?? 0;
    };

    const tempoComConta = await mediana(existente.email);
    const tempoSemConta = await mediana(desconhecido);
    expect(tempoSemConta).toBeGreaterThan(tempoComConta / 3);
    expect(tempoSemConta).toBeLessThan(tempoComConta * 3);
  });
});
