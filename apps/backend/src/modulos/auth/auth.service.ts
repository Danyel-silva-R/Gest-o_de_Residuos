import type { Ambiente } from '../../config/env';
import type { Origem } from '../../db/data-source';
import { ErroAplicacao } from '../../core/erros/erro-aplicacao';
import { hashIdentificador } from '../../core/seguranca/seguranca.regras';
import { registrarCsrfDaSessao } from '../../core/seguranca/csrf';
import { gerarId, gerarToken, hashToken } from '../../core/sessao/aleatorio';
import { conferirSenha, gerarHashSenha } from '../../core/sessao/senha';
import {
  avaliarLimiteLogin,
  expiracaoRecuperacao,
  expiracaoSessao,
  normalizarEmail,
  validarTokenRecuperacao,
} from './auth.regras';
import { sessaoRepository, type SessaoGravada } from './auth.repository';
import type { EntradaCadastro, EntradaLogin } from './auth.schemas';

/**
 * Regra de aplicacao do modulo auth. Recebe o `Origem` (banco), o ambiente e o
 * instante: a integracao usa um banco de teste e a regra continua testavel.
 */

export interface ContextoAuth {
  ambiente: Ambiente;
  origem: Origem;
  agora: () => Date;
  /** IP e User-Agent entram apenas como hash: nenhum dado pessoal em claro. */
  ipHash?: string | null;
  dispositivoHash?: string | null;
}

export function hashIp(ambiente: Ambiente, ip: string | undefined): string | null {
  return ip ? hashIdentificador(ambiente.sessaoSegredo, `ip:${ip}`) : null;
}

export function hashDispositivo(ambiente: Ambiente, userAgent: string | undefined): string | null {
  return userAgent ? hashIdentificador(ambiente.sessaoSegredo, `ua:${userAgent}`) : null;
}

export interface SessaoEmitida {
  sessaoId: string;
  token: string;
  maxAgeMs: number;
  csrfToken: string;
  csrfMaxAgeMs: number;
  usuario: { id: string; nome: string; email: string };
}

interface VinculoDaSessao {
  organizacaoId: string;
  membroId: string;
  versaoVinculo: number;
}

async function emitirSessao(
  ctx: ContextoAuth,
  usuario: { id: string; nome: string; email: string; versaoSessao: number },
  vinculo: VinculoDaSessao | null,
): Promise<SessaoEmitida> {
  const agora = ctx.agora();
  const token = gerarToken();
  const maxAgeMs = ctx.ambiente.sessaoExpiraHoras * 3_600_000;
  const sessao: SessaoGravada = {
    id: gerarId(),
    usuarioId: usuario.id,
    tokenHash: hashToken(ctx.ambiente.sessaoSegredo, token),
    expiraEm: expiracaoSessao(agora, ctx.ambiente.sessaoExpiraHoras),
    revogadaEm: null,
    versaoUsuario: usuario.versaoSessao,
    versaoVinculo: vinculo?.versaoVinculo ?? null,
    organizacaoId: vinculo?.organizacaoId ?? null,
    membroId: vinculo?.membroId ?? null,
    ipHash: ctx.ipHash ?? null,
    dispositivoHash: ctx.dispositivoHash ?? null,
  };
  await sessaoRepository.criarSessao(ctx.origem, sessao);
  const csrf = await registrarCsrfDaSessao(
    { ambiente: ctx.ambiente, origem: ctx.origem, agora: () => agora },
    sessao.id,
  );

  return {
    sessaoId: sessao.id,
    token,
    maxAgeMs,
    csrfToken: csrf.token,
    csrfMaxAgeMs: csrf.maxAgeMs,
    usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email },
  };
}

export const authService = {
  /**
   * Cadastro de cidadao: cria a conta e a sessao. Hash de senha, CPF e telefone
   * nunca saem na resposta (o schema de saida so declara campos publicos).
   */
  async cadastrar(ctx: ContextoAuth, entrada: EntradaCadastro): Promise<SessaoEmitida> {
    const email = normalizarEmail(entrada.email);
    const existente = await sessaoRepository.buscarUsuarioPorEmail(ctx.origem, email);
    if (existente) {
      throw ErroAplicacao.conflito('EmailJaCadastrado', 'Ja existe uma conta com este e-mail.');
    }
    const agora = ctx.agora();
    const usuario = {
      id: gerarId(),
      nome: entrada.nome.trim(),
      email,
      senhaHash: await gerarHashSenha(entrada.senha, ctx.ambiente.argon2),
      telefone: entrada.telefone ?? null,
      cpf: null,
      situacao: 'ativo' as const,
      versaoSessao: 0,
      ultimoAcessoEm: agora,
    };
    await sessaoRepository.criarUsuario(ctx.origem, usuario);
    return emitirSessao(ctx, usuario, null);
  },

  /**
   * Login. A (LOGIN_MAX_TENTATIVAS + 1)-esima entrada na janela de
   * LOGIN_JANELA_MINUTOS para o mesmo (identificador, IP) responde 429.
   */
  async login(ctx: ContextoAuth, entrada: EntradaLogin): Promise<SessaoEmitida> {
    const email = normalizarEmail(entrada.email);
    const ipHash = ctx.ipHash ?? 'sem-ip';
    const agora = ctx.agora();
    const desde = new Date(agora.getTime() - ctx.ambiente.loginJanelaMinutos * 60_000);
    const tentativas = await sessaoRepository.listarTentativas(ctx.origem, email, ipHash, desde);
    const decisao = avaliarLimiteLogin(
      tentativas,
      { limite: ctx.ambiente.loginMaxTentativas, janelaMinutos: ctx.ambiente.loginJanelaMinutos },
      agora,
    );
    if (decisao.bloqueado) {
      throw ErroAplicacao.limiteExcedido(
        'Muitas tentativas de login. Aguarde antes de tentar de novo.',
        decisao.retryAfterSegundos,
      );
    }

    const usuario = await sessaoRepository.buscarUsuarioPorEmail(ctx.origem, email);
    const senhaConfere = usuario ? await conferirSenha(usuario.senhaHash, entrada.senha) : false;
    if (!usuario || !senhaConfere) {
      await sessaoRepository.registrarTentativa(ctx.origem, {
        id: gerarId(),
        identificador: email,
        ipHash,
        criadaEm: agora,
      });
      throw ErroAplicacao.naoAutenticado('E-mail ou senha incorretos.');
    }
    if (usuario.situacao !== 'ativo') {
      throw new ErroAplicacao({
        code: 'ContaBloqueada',
        httpStatus: 403,
        message: 'Esta conta esta bloqueada.',
      });
    }

    await sessaoRepository.limparTentativas(ctx.origem, email, ipHash);
    await sessaoRepository.limparTentativasAnteriores(
      ctx.origem,
      new Date(agora.getTime() - ctx.ambiente.loginJanelaMinutos * 60_000),
    );
    await sessaoRepository.limparSessoesExpiradas(ctx.origem, agora);
    await sessaoRepository.registrarAcesso(ctx.origem, usuario.id, agora);

    const vinculo = await sessaoRepository.buscarVinculoAtivo(ctx.origem, usuario.id);
    return emitirSessao(
      ctx,
      usuario,
      vinculo
        ? {
            organizacaoId: vinculo.organizacaoId,
            membroId: vinculo.id,
            versaoVinculo: vinculo.versaoVinculo,
          }
        : null,
    );
  },

  /** Revoga a sessao do cookie atual. O token antigo deixa de valer. */
  async logout(ctx: ContextoAuth, sessaoId: string): Promise<void> {
    await sessaoRepository.revogarSessao(ctx.origem, sessaoId, ctx.agora());
  },

  /** Encerra todas as sessoes do usuario (inclusive a atual). */
  async encerrarSessoes(ctx: ContextoAuth, usuarioId: string): Promise<void> {
    await sessaoRepository.revogarTodasDoUsuario(ctx.origem, usuarioId, ctx.agora());
  },

  /**
   * Emite o token de recuperacao (uso unico, 30 min) e persiste so o hash.
   * A entrega ao usuario e decisao pendente: a rota responde 202 sem o token.
   * Resposta identica exista ou nao a conta (nao revela cadastro).
   */
  async solicitarRecuperacao(
    ctx: ContextoAuth,
    emailBruto: string,
    entregar: (token: string, expiraEm: Date) => Promise<void>,
  ): Promise<{ emitido: boolean; expiraEm: Date }> {
    const email = normalizarEmail(emailBruto);
    const agora = ctx.agora();
    const expiraEm = expiracaoRecuperacao(agora, ctx.ambiente.recuperacaoExpiraMinutos);
    const usuario = await sessaoRepository.buscarUsuarioPorEmail(ctx.origem, email);
    if (!usuario) {
      return { emitido: false, expiraEm };
    }
    await sessaoRepository.invalidarRecuperacoesAbertas(ctx.origem, usuario.id, agora);
    const token = gerarToken();
    await sessaoRepository.criarRecuperacao(ctx.origem, {
      id: gerarId(),
      usuarioId: usuario.id,
      tokenHash: hashTokenRecuperacao(ctx.ambiente, token),
      expiraEm,
    });
    // Canal de entrega (hoje: nada a fazer enquanto a decisao estiver pendente).
    await entregar(token, expiraEm);
    return { emitido: true, expiraEm };
  },

  /**
   * Define a nova senha com o token da URL. Token usado ou expirado responde
   * 400 (`RecuperacaoInvalida`); o uso unico e garantido no UPDATE atomico.
   */
  async definirSenha(ctx: ContextoAuth, token: string, novaSenha: string): Promise<void> {
    const agora = ctx.agora();
    const registro = await sessaoRepository.buscarRecuperacaoPorHash(
      ctx.origem,
      hashTokenRecuperacao(ctx.ambiente, token),
    );
    const validacao = validarTokenRecuperacao(registro, agora);
    if (!validacao.ok || !registro) {
      throw ErroAplicacao.entradaInvalida(
        [{ field: 'token', message: 'Token de recuperacao invalido.' }],
        'Token de recuperacao invalido ou expirado.',
      );
    }
    const consumido = await sessaoRepository.consumirRecuperacao(ctx.origem, registro.id, agora);
    // Sem alteracao de linha (corrida perdida) o token ja tinha sido usado: a
    // revalida acima tambem cobre o uso repetido no mesmo instante.
    if (!consumido) {
      throw ErroAplicacao.entradaInvalida(
        [{ field: 'token', message: 'Token de recuperacao ja utilizado.' }],
        'Token de recuperacao invalido ou expirado.',
      );
    }
    const senhaHash = await gerarHashSenha(novaSenha, ctx.ambiente.argon2);
    await sessaoRepository.atualizarSenha(ctx.origem, registro.usuarioId, senhaHash);
    // Trocar a senha derruba qualquer sessao anterior.
    await sessaoRepository.revogarTodasDoUsuario(ctx.origem, registro.usuarioId, agora);
  },

  /** Sessao valida do cookie ou null (guardas e GET /me). */
  async sessaoAtual(
    ctx: ContextoAuth,
    tokenDoCookie: string,
  ): Promise<{ sessao: SessaoGravada; usuario: UsuarioPublico } | null> {
    const sessao = await sessaoRepository.buscarSessaoPorHash(
      ctx.origem,
      hashToken(ctx.ambiente.sessaoSegredo, tokenDoCookie),
    );
    if (!sessao) {
      return null;
    }
    if (sessao.revogadaEm || sessao.expiraEm.getTime() <= ctx.agora().getTime()) {
      return null;
    }
    const usuario = await sessaoRepository.buscarUsuarioPorId(ctx.origem, sessao.usuarioId);
    if (!usuario || usuario.situacao !== 'ativo' || sessao.versaoUsuario !== usuario.versaoSessao) {
      return null;
    }
    return { sessao, usuario };
  },
};

export type UsuarioPublico = {
  id: string;
  nome: string;
  email: string;
  telefone: string | null;
  cpf: string | null;
  versaoSessao: number;
};

/** Hash do token de recuperacao: o token em claro nunca e gravado. */
export function hashTokenRecuperacao(ambiente: Ambiente, token: string): string {
  return hashToken(ambiente.sessaoSegredo, `recuperacao:${token}`);
}
