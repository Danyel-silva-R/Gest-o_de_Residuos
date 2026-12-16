import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { CommonModule } from '../../common/common.module';
import { env } from '../../common/config/env.instance';
import { LEITOR_DE_SESSAO, VERIFICADOR_DE_CSRF } from '../../common/tenant/tenant.interceptor';
import { TenantInterceptor } from '../../common/tenant/tenant.interceptor';
import { AuthController } from './auth.controller';
import { ContasService, HashDeSenha } from './contas.service';
import { CsrfService } from './csrf.service';
import { ENTREGA_DE_RECUPERACAO, EntregaDeRecuperacaoPorAmbiente } from './entrega-de-recuperacao';
import {
  ARMAZEM_DE_RECUPERACAO,
  ARMAZEM_DE_SESSAO,
  ARMAZEM_DE_TENTATIVAS,
  assinaturaDeSessao,
  RecuperacaoEmMemoria,
  SessaoEmMemoria,
  TentativasEmMemoria,
} from './estado';
import { HashArgon2 } from './hash-argon2';
import { LimiteDeCadastro } from './limite-de-cadastro';
import { LoginService } from './login.service';
import { PurgadorDeArmazens } from './purgador-de-armazens';
import { RecuperacaoService } from './recuperacao.service';
import { SessaoService } from './sessao.service';

/**
 * Modulo de auth.
 *
 * O `TenantInterceptor` e registrado AQUI (e nao no CommonModule) porque ele
 * depende do `LEITOR_DE_SESSAO` de auth; no CommonModule o Nest resolveria o
 * interceptor no contexto de CommonModule, onde esse provider nao existe
 * (inclusive `APP_INTERCEPTOR` registrado dentro de um modulo e resolvido no
 * contexto do proprio modulo).
 *
 * Adapters em memoria (P-03: o schema nao tem tabela de sessao nem de token
 * de recuperacao, e criar tabela e proibido). Trocar por Redis e mexer so nos
 * providers: os services dependem dos contratos abstratos.
 */
@Module({
  imports: [CommonModule],
  controllers: [AuthController],
  providers: [
    { provide: HashDeSenha, useFactory: () => new HashArgon2(env.argon2) },
    {
      // R3: o armazem indexa a sessao pelo MESMO HMAC que o cookie carrega
      // (`SessaoService` usa `IdentificadorDeSessao.assinar`). Assim a leitura e
      // um `get` direto, e nao uma varredura com um HMAC por sessao viva.
      provide: ARMAZEM_DE_SESSAO,
      useFactory: () => new SessaoEmMemoria(assinaturaDeSessao(env.sessionSecret)),
    },
    { provide: ARMAZEM_DE_TENTATIVAS, useClass: TentativasEmMemoria },
    { provide: ARMAZEM_DE_RECUPERACAO, useClass: RecuperacaoEmMemoria },
    {
      // Sem provedor de e-mail (P-03): em dev o token vira arquivo local; nos
      // demais ambientes nada e entregue e o token expira sem uso.
      provide: ENTREGA_DE_RECUPERACAO,
      useFactory: () => new EntregaDeRecuperacaoPorAmbiente(env),
    },
    LimiteDeCadastro,
    ContasService,
    LoginService,
    RecuperacaoService,
    CsrfService,
    SessaoService,
    // C5: sem este timer, uma entrada vencida so sai do `Map` quando a mesma
    // chave volta a ser lida (ou nunca sai).
    PurgadorDeArmazens,
    { provide: LEITOR_DE_SESSAO, useExisting: SessaoService },
    { provide: VERIFICADOR_DE_CSRF, useExisting: CsrfService },
    { provide: APP_INTERCEPTOR, useClass: TenantInterceptor },
  ],
  // `ARMAZEM_DE_TENTATIVAS` e exportado para o rate limit do POST de
  // solicitacoes (D12) usar o MESMO contador — uma unica janela em memoria,
  // nao duas independentes.
  exports: [SessaoService, CsrfService, ARMAZEM_DE_TENTATIVAS],
})
export class AuthModule {}
