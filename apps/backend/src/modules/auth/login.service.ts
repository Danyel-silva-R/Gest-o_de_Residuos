import { randomBytes } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { env } from '../../common/config/env.instance';
import { Erros } from '../../common/errors/erros';
import { avaliarBloqueioLogin } from '../../common/security/login-throttle.rules';
import type { VinculoAtivo } from '../../common/tenant/scope.rules';
import { TenantService } from '../../common/tenant/tenant.service';
import { ContasService, HashDeSenha } from './contas.service';
import type { DadosLogin } from './dto';
import {
  ARMAZEM_DE_SESSAO,
  ARMAZEM_DE_TENTATIVAS,
  type ArmazemDeSessao,
  type ArmazemDeTentativas,
  type Sessao,
} from './estado';
import { chaveDaConta, chaveDeLogin, chaveDoIp, normalizarEmail } from './throttle.chaves';

export interface ResultadoDoLogin {
  sessao: Sessao;
  vinculo: VinculoAtivo | null;
}

/**
 * Login com bloqueio progressivo (RF02 / C4 / C7).
 *
 * Tres contadores por tentativa, todos com `LOGIN_MAX_TENTATIVAS` (5), o maior
 * prazo vencendo:
 * - `(e-mail normalizado, IP)`: 5 falhas travam aquela conta AQUELE IP;
 * - `conta:<e-mail>`: a mesma conta de varios IPs tambem para;
 * - `ip:<ip>`: e-mails rotativos do mesmo atacante param (credential stuffing).
 * Um login certo limpa os contadores da conta (aquele IP e a conta), nunca o do
 * IP — um atacante nao "limpa" o proprio endereco acertando uma senha.
 */
@Injectable()
export class LoginService {
  constructor(
    private readonly contas: ContasService,
    private readonly hash: HashDeSenha,
    @Inject(ARMAZEM_DE_SESSAO) private readonly armazemDeSessao: ArmazemDeSessao,
    @Inject(ARMAZEM_DE_TENTATIVAS) private readonly tentativas: ArmazemDeTentativas,
    private readonly tenantService: TenantService,
  ) {}

  /**
   * Hash descartavel para e-mail desconhecido: sem ele, "e-mail existe" custa
   * muito mais que "e-mail nao existe" e o tempo de resposta vira oraculo.
   * Gerado no boot (`onModuleInit`), nunca na primeira requisicao: pagar um
   * Argon2id a mais no primeiro login de um e-mail inventado seria justamente
   * o desequilibrio que ele existe para esconder.
   */
  private hashDescartavel?: string;

  async onModuleInit(): Promise<void> {
    this.hashDescartavel = await this.hash.gerar(randomBytes(32).toString('base64url'));
  }

  async entrar(
    dados: DadosLogin,
    opcoes: {
      agora?: number;
      ttlSessaoMs?: number;
      organizacao?: string | null;
      ip?: string;
    } = {},
  ): Promise<ResultadoDoLogin> {
    const agora = opcoes.agora ?? Date.now();
    const janelaMs = env.loginJanelaMinutos * 60_000;
    const email = normalizarEmail(dados.email);
    const ip = opcoes.ip ?? 'desconhecido';

    // O limite e o mesmo (LOGIN_MAX_TENTATIVAS, 5): cinco falhas derrubam tanto
    // a conta naquele IP quanto o endereco inteiro (rotativos) quanto a conta em
    // si — uma conta atacada de varios IPs tambem para.
    const chaves = [chaveDeLogin(email, ip), chaveDaConta(email), chaveDoIp(ip)];
    const bloqueio = await this.avaliarBloqueio(chaves, agora, janelaMs);
    if (bloqueio) {
      throw Erros.muitasTentativas(bloqueio);
    }

    const usuario = await this.contas.buscarCredenciais(dados.email);
    // Oraculo de tempo: e-mail desconhecido gasta o mesmo Argon2id de um
    // conhecido (o hash descartavel existe desde o boot).
    this.hashDescartavel ??= await this.hash.gerar(randomBytes(32).toString('base64url'));
    const senhaOk = await this.hash.conferir(
      usuario?.senhaHash ?? this.hashDescartavel,
      dados.senha,
    );
    if (usuario === null || !senhaOk || !usuario.ativo) {
      await this.tentativas.registrarFalha(chaves, new Date(agora), janelaMs);
      throw Erros.credenciaisInvalidas();
    }

    // Organizacao que nao opera corta o login antes de qualquer consulta
    // municipal: basta haver UMA ativa para a sessao abrir. Candidatos: a
    // organizacao indicada no login (id ou slug) e as que o app enxerga — cada
    // vinculo e reconferido em `membro_organizacao` antes de valer.
    const dica = await this.tenantService.organizacaoPorIdOuSlug(opcoes.organizacao ?? null);
    const candidatos = dica ? [dica.id] : [];
    const vinculos = await this.tenantService.vinculosDoUsuario(usuario.id, candidatos);
    this.tenantService.registrarVinculos(usuario.id, vinculos, candidatos);
    if (vinculos.length > 0 && !vinculos.some((vinculo) => vinculo.ativa)) {
      throw Erros.organizacaoInativa();
    }
    const vinculo = vinculos.find((item) => item.ativa) ?? null;

    // Login certo limpa os contadores desta conta (aquele IP e a conta); o do
    // IP continua, para um atacante nao "limpar" o proprio endereco acertando
    // uma senha.
    await this.tentativas.limpar(chaveDeLogin(email, ip));
    await this.tentativas.limpar(chaveDaConta(email));
    const ttl = opcoes.ttlSessaoMs ?? env.sessionExpiraHoras * 3_600_000;
    const sessao = await this.armazemDeSessao.criar(usuario.id, ttl, vinculo?.tenantId ?? null);
    return { sessao, vinculo };
  }

  /**
   * Contadores avaliados lado a lado (o maior prazo vence):
   * - `email|ip`: criterio da etapa (5 falhas na conta daquele IP -> 429);
   * - `email`: a conta travada tambem contra ataque distribuido;
   * - `ip:<ip>`: e-mails rotativos do mesmo atacante.
   */
  private async avaliarBloqueio(
    chaves: readonly string[],
    agora: number,
    janelaMs: number,
  ): Promise<number | null> {
    const esperas: number[] = [];
    for (const chave of chaves) {
      const registro = await this.tentativas.ler(chave);
      const avaliacao = avaliarBloqueioLogin(
        (registro?.falhas ?? []).map((data) => data.getTime()),
        agora,
        env.loginMaxTentativas,
        janelaMs,
      );
      if (avaliacao.bloqueado) {
        esperas.push(avaliacao.retryAfterSegundos);
      }
    }
    return esperas.length > 0 ? Math.max(...esperas) : null;
  }
}
