import { Inject, Injectable } from '@nestjs/common';
import { Erros } from '../../common/errors/erros';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { PapelDeOrganizacao } from '../../common/tenant/scope.rules';
import type { DadosCadastro } from './dto';
import { ARMAZEM_DE_SESSAO, type ArmazemDeSessao, type Sessao } from './estado';

/** Custo Argon2id fixado na instancia (configurado em `env.argon2`). */
export interface ParametrosArgon2 {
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

@Injectable()
export class ContasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly hash: HashDeSenha,
    @Inject(ARMAZEM_DE_SESSAO) private readonly armazemDeSessao: ArmazemDeSessao,
  ) {}

  /** Cadastro: cria `usuario` (tabela global, sem RLS) e devolve so dados publicos. */
  async cadastrar(dados: DadosCadastro): Promise<UsuarioAutenticado> {
    const existente = await this.prisma.usuario.findUnique({
      where: { email: dados.email },
      select: { id: true },
    });
    if (existente) {
      throw Erros.conflito('E-mail ja cadastrado.');
    }

    const senhaHash = await this.hash.gerar(dados.senha);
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

  /** Abre sessao para o usuario (o cookie e montado pelo controller). */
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
