import { Inject, Injectable } from '@nestjs/common';
import { Erros } from '../../common/errors/erros';
import { env } from '../../common/config/env.instance';
import { avaliarBloqueioLogin, falhasNaJanela } from '../../common/security/login-throttle.rules';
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

export interface ResultadoDoLogin {
  sessao: Sessao;
  vinculo: VinculoAtivo | null;
}

/**
 * Login com bloqueio progressivo por e-mail (C7 / RF02): depois de `limite`
 * falhas na janela, a proxima tentativa e 429 com `Retry-After`. A mesma regra
 * pura `avaliarBloqueioLogin` decide o bloqueio — aqui so ha I/O.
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

  async entrar(
    dados: DadosLogin,
    opcoes: { agora?: number; ttlSessaoMs?: number } = {},
  ): Promise<ResultadoDoLogin> {
    const agora = opcoes.agora ?? Date.now();
    const janelaMs = env.loginJanelaMinutos * 60_000;
    const chave = dados.email;

    const anterior = await this.tentativas.ler(chave);
    const falhasEm = (anterior?.falhas ?? []).map((data) => data.getTime());

    const bloqueio = avaliarBloqueioLogin(falhasEm, agora, env.loginMaxTentativas, janelaMs);
    if (bloqueio.bloqueado) {
      throw Erros.muitasTentativas(bloqueio.retryAfterSegundos);
    }

    const usuario = await this.contas.buscarCredenciais(dados.email);
    const senhaOk =
      usuario !== null ? await this.hash.conferir(usuario.senhaHash, dados.senha) : false;
    if (usuario === null || !senhaOk || !usuario.ativo) {
      const falhas = [...falhasNaJanela(falhasEm, agora, janelaMs), agora];
      await this.tentativas.salvar(chave, {
        falhas: falhas.map((instante) => new Date(instante)),
        bloqueadoAte: null,
      });
      throw Erros.credenciaisInvalidas();
    }

    // Organizacao inativa corta o login antes de qualquer consulta municipal.
    const vinculo = await this.tenantService.resolverVinculo(usuario.id);
    if (vinculo && !vinculo.ativa) {
      throw Erros.organizacaoInativa();
    }

    await this.tentativas.limpar(chave);
    const ttl = opcoes.ttlSessaoMs ?? env.sessionExpiraHoras * 3_600_000;
    const sessao = await this.armazemDeSessao.criar(usuario.id, ttl);
    return { sessao, vinculo };
  }
}
