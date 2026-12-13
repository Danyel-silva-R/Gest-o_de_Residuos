import { carregarEnv, type Ambiente } from '../src/config/env';
import { ErroAplicacao } from '../src/core/erros/erro-aplicacao';
import { CsrfToken } from '../src/db/entidades/csrf-token.entidade';
import { RecuperacaoSenha } from '../src/db/entidades/recuperacao-senha.entidade';
import { Sessao } from '../src/db/entidades/sessao.entidade';
import { TentativaLogin } from '../src/db/entidades/tentativa-login.entidade';
import { Usuario } from '../src/db/entidades/usuario.entidade';
import { gerarHashSenha } from '../src/core/sessao/senha';
import { gerarId, gerarToken } from '../src/core/sessao/aleatorio';
import {
  authService,
  hashTokenRecuperacao,
  type ContextoAuth,
} from '../src/modulos/auth/auth.service';
import { avaliarLimiteLogin } from '../src/modulos/auth/auth.regras';
import { BancoFalso } from './ajuda/fakes';

/**
 * Regra de aplicacao do login/limite/cadastro contra um banco falso.
 * O banco de verdade (sessao, CSRF, recuperacao) e provado na integracao.
 */

const custoRapido = { memoriaKib: 8192, iteracoes: 1, paralelismo: 1 };
const ambiente: Ambiente = {
  ...carregarEnv({}),
  argon2: custoRapido,
  loginMaxTentativas: 5,
  loginJanelaMinutos: 5,
  recuperacaoExpiraMinutos: 30,
};

let relogio = new Date('2026-12-13T12:00:00.000Z');
let banco: BancoFalso;

function contexto(): ContextoAuth {
  return {
    ambiente,
    origem: banco.origem(),
    agora: () => relogio,
    ipHash: 'hash-do-ip',
    dispositivoHash: null,
  };
}

async function criarConta(email: string, senha: string): Promise<void> {
  await banco.tabela(Usuario).insert({
    id: gerarId(),
    nome: 'Pessoa de Teste',
    email,
    senhaHash: await gerarHashSenha(senha, custoRapido),
    telefone: null,
    cpf: null,
    situacao: 'ativo',
    versaoSessao: 0,
    ultimoAcessoEm: null,
  });
}

const limite = { limite: ambiente.loginMaxTentativas, janelaMinutos: ambiente.loginJanelaMinutos };

/** Tentativas de login feitas agora (dentro da janela). */
function recentes(quantas: number): { quando: Date }[] {
  return Array.from({ length: quantas }, (_, i) => ({
    quando: new Date(relogio.getTime() - i * 1_000),
  }));
}

async function codigoDaFalha(
  acao: () => Promise<unknown>,
): Promise<{ status: number; erro: ErroAplicacao }> {
  try {
    await acao();
  } catch (erro) {
    if (erro instanceof ErroAplicacao) {
      return { status: erro.httpStatus, erro };
    }
    throw erro;
  }
  throw new Error('esperava erro');
}

beforeEach(() => {
  relogio = new Date('2026-12-13T12:00:00.000Z');
  banco = new BancoFalso([Usuario, Sessao, CsrfToken, TentativaLogin, RecuperacaoSenha]);
  banco.usarAlvoConversa = true;
});

describe('cadastro', () => {
  it('guarda Argon2id e devolve so identidade publica (sem senhaHash)', async () => {
    const sessao = await authService.cadastrar(contexto(), {
      nome: 'Maria',
      email: 'Maria@Exemplo.test',
      senha: 'senha-segura',
    });

    const gravado = banco.tabela(Usuario).linhas[0] as Record<string, unknown>;
    expect(String(gravado.senhaHash)).toMatch(/^\$argon2id\$/);
    expect(gravado.email).toBe('maria@exemplo.test');
    expect(sessao.usuario).toEqual({ id: gravado.id, nome: 'Maria', email: 'maria@exemplo.test' });
    expect(JSON.stringify(sessao)).not.toMatch(/senhaHash|\$argon2/);
  });

  it('e-mail repetido responde 409', async () => {
    await criarConta('igual@exemplo.test', 'senha-segura');

    const falha = await codigoDaFalha(() =>
      authService.cadastrar(contexto(), {
        nome: 'Outra',
        email: 'igual@exemplo.test',
        senha: 'senha-segura',
      }),
    );

    expect(falha.status).toBe(409);
  });
});

describe('login e limite de falhas', () => {
  it('senha certa cria sessao com hash no banco (token em claro so no cookie)', async () => {
    await criarConta('ok@exemplo.test', 'senha-segura');

    const sessao = await authService.login(contexto(), {
      email: 'ok@exemplo.test',
      senha: 'senha-segura',
    });

    const linha = banco.tabela(Sessao).linhas[0] as Record<string, unknown>;
    expect(linha.tokenHash).not.toBe(sessao.token);
    expect(sessao.token.length).toBeGreaterThan(30);
  });

  it('a 6a tentativa na janela tambem e bloqueada com a senha certa', () => {
    expect(avaliarLimiteLogin(recentes(5), limite, relogio)).toMatchObject({
      bloqueado: true,
    });
    expect(avaliarLimiteLogin(recentes(4), limite, relogio).bloqueado).toBe(false);
  });

  it('depois de 5 minutos a janela expira e o login volta a funcionar', async () => {
    await criarConta('janela@exemplo.test', 'senha-segura');
    const foraDaJanela = new Date(relogio.getTime() + 5 * 60_000 + 1_000);
    expect(avaliarLimiteLogin(recentes(5), limite, foraDaJanela).bloqueado).toBe(false);

    const sessao = await authService.login(contexto(), {
      email: 'janela@exemplo.test',
      senha: 'senha-segura',
    });

    expect(sessao.token).toBeTruthy();
  });

  it('cada recusa de senha devolve erro no mesmo formato, sem revelar se o e-mail existe', async () => {
    await criarConta('existe@exemplo.test', 'senha-segura');
    const comConta = await codigoDaFalha(() =>
      authService.login(contexto(), { email: 'existe@exemplo.test', senha: 'errada' }),
    );
    const semConta = await codigoDaFalha(() =>
      authService.login(contexto(), { email: 'nao-existe@exemplo.test', senha: 'errada' }),
    );

    expect(comConta.status).toBe(401);
    expect(semConta.status).toBe(401);
    expect(semConta.erro.code).toBe(comConta.erro.code);
    expect(semConta.erro.message).toBe(comConta.erro.message);
  });
});

describe('recuperacao de senha', () => {
  it('guarda so o hash do token e emite um token longo para o canal de entrega', async () => {
    await criarConta('rec@exemplo.test', 'senha-antiga');
    let emitido = '';
    const resultado = await authService.solicitarRecuperacao(
      contexto(),
      'rec@exemplo.test',
      async (token) => {
        emitido = token;
      },
    );
    expect(resultado.emitido).toBe(true);
    expect(emitido.length).toBeGreaterThan(20);
    const gravado = banco.tabela(RecuperacaoSenha).linhas[0] as Record<string, unknown>;
    expect(gravado.tokenHash).toBe(hashTokenRecuperacao(ambiente, emitido));
    expect(JSON.stringify(gravado)).not.toContain(emitido);
  });

  it('token desconhecido ou expirado responde 400 (uso unico e provado em Postgres)', async () => {
    await criarConta('exp@exemplo.test', 'senha-antiga');
    let emitido = '';
    await authService.solicitarRecuperacao(contexto(), 'exp@exemplo.test', async (token) => {
      emitido = token;
    });

    const desconhecido = await codigoDaFalha(() =>
      authService.definirSenha(contexto(), gerarToken(), 'senha-nova-1'),
    );
    expect(desconhecido.status).toBe(400);

    const registro = banco.tabela(RecuperacaoSenha).linhas[0] as Record<string, unknown>;
    (registro as { expiraEm: Date }).expiraEm = new Date(relogio.getTime() - 1);
    const expirado = await codigoDaFalha(() =>
      authService.definirSenha(contexto(), emitido, 'senha-nova-2'),
    );
    expect(expirado.status).toBe(400);
  });

  it('e-mail sem conta responde igual (nao revela cadastro)', async () => {
    const resultado = await authService.solicitarRecuperacao(
      contexto(),
      'ninguem@exemplo.test',
      async () => {
        throw new Error('nao deveria emitir');
      },
    );

    expect(resultado.emitido).toBe(false);
  });
});

describe('logout e encerrar sessoes', () => {
  it('login, logout e encerrar sessoes nao lancam (revogacao provada em Postgres)', async () => {
    await criarConta('sessao@exemplo.test', 'senha-segura');
    const sessao = await authService.login(contexto(), {
      email: 'sessao@exemplo.test',
      senha: 'senha-segura',
    });

    await expect(authService.logout(contexto(), sessao.sessaoId)).resolves.toBeUndefined();
    await expect(
      authService.encerrarSessoes(contexto(), sessao.usuario.id),
    ).resolves.toBeUndefined();
    expect(banco.tabela(Sessao).linhas).toHaveLength(1);
  });
});
