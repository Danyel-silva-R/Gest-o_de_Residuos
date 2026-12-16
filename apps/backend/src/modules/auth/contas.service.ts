import { Inject, Injectable } from '@nestjs/common';
import { ErroDeAplicacao, Erros } from '../../common/errors/erros';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { PapelDeOrganizacao } from '../../common/tenant/scope.rules';
import type { DadosCadastro } from './dto';
import { ARMAZEM_DE_SESSAO, type ArmazemDeSessao, type Sessao } from './estado';

/** Custo Argon2id fixado na instancia (configurado em `env.argon2`). */ export interface ParametrosArgon2 {
  memoriaKib: number;
  iteracoes: number;
  paralelismo: number;
}

/** Hash e verificacao de senha (Argon2id, sem nada em texto claro no banco). */
export abstract class HashDeSenha {
  abstract gerar(senha: string): Promise<string>;
  abstract conferir(hash: string, senha: string): Promise<boolean>;
  abstract parametros(): ParametrosArgon2;
}

/** Dados do usuario autenticado devolvidos pela API (nunca o hash). */
export interface UsuarioAutenticado {
  id: string;
  nome: string;
  email: string;
  criadoEm: string;
  papel: PapelDeOrganizacao | null;
  organizationId: string | null;
}

export interface ResultadoLogin {
  usuario: UsuarioAutenticado;
  sessao: Sessao;
}

/**
 * Recusa do cadastro que nao diz o motivo (C7): o mesmo 409 para "e-mail ja
 * cadastrado" e para qualquer outra falha de escrita.
 */
function cadastroRecusado(): ErroDeAplicacao {
  return Erros.conflito('Cadastro nao concluido. Se voce ja tem conta, entre com ela.');
}

@Injectable()
export class ContasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly hash: HashDeSenha,
    @Inject(ARMAZEM_DE_SESSAO) private readonly armazemDeSessao: ArmazemDeSessao,
  ) {}

  /**
   * Cadastro: cria `usuario` (tabela global, sem RLS) e devolve so dados
   * publicos.
   *
   * C7: a resposta nunca confirma que o e-mail ja tem conta. O Argon2id e
   * gasto nos dois caminhos (mesmo tempo) e o codigo/mensagem sao os mesmos de
   * uma recusa por qualquer motivo — quem descobre "ja cadastrado" e o e-mail
   * que o proprio usuario informou.
   */
  async cadastrar(dados: DadosCadastro): Promise<UsuarioAutenticado> {
    const senhaHash = await this.hash.gerar(dados.senha);
    const existente = await this.prisma.usuario.findUnique({
      where: { email: dados.email },
      select: { id: true },
    });
    if (existente) {
      throw cadastroRecusado();
    }

    try {
      const usuario = await this.prisma.usuario.create({
        data: { nome: dados.nome, email: dados.email, senhaHash },
        select: { id: true, nome: true, email: true, criadoEm: true },
      });

      return {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        criadoEm: usuario.criadoEm.toISOString(),
        papel: null,
        organizationId: null,
      };
    } catch {
      // Corrida entre dois cadastros do mesmo e-mail: a resposta e a mesma.
      throw cadastroRecusado();
    }
  }

  /** Dados publicos do usuario logado (nunca o hash). */
  async buscarPorId(usuarioId: string): Promise<UsuarioAutenticado | null> {
    const usuario = await this.prisma.usuario.findUnique({
      where: { id: usuarioId },
      select: { id: true, nome: true, email: true, criadoEm: true },
    });
    if (!usuario) {
      return null;
    }
    return {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      criadoEm: usuario.criadoEm.toISOString(),
      papel: null,
      organizationId: null,
    };
  }

  /**
   * Abre sessao para o usuario (o cookie e montado pelo controller).
   *
   * R3: o armazem indexa a sessao pela assinatura que vai no cookie
   * (`assinatura.assinar(id)`), entao a leitura numa requisicao e um `get`
   * direto — nunca uma varredura das sessoes vivas.
   */
  async abrirSessao(usuarioId: string, ttlMs: number): Promise<Sessao> {
    return this.armazemDeSessao.criar(usuarioId, ttlMs);
  }

  /**
   * Credenciais para o login. `usuario` e a unica tabela sem RLS (P-06):
   * aqui a busca e pela chave unica global de e-mail, nunca por tenant.
   */
  async buscarCredenciais(
    email: string,
  ): Promise<{ id: string; senhaHash: string; ativo: boolean } | null> {
    return this.prisma.usuario.findUnique({
      where: { email },
      select: { id: true, senhaHash: true, ativo: true },
    });
  }

  /** Troca o hash da senha do proprio usuario (nunca o devolve). */
  async definirSenha(usuarioId: string, senhaHash: string): Promise<void> {
    await this.prisma.usuario.update({
      where: { id: usuarioId },
      data: { senhaHash },
      select: { id: true },
    });
  }

  async encerrarSessao(sessaoId: string): Promise<void> {
    await this.armazemDeSessao.revogar(sessaoId);
  }
}
