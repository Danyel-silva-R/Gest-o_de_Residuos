import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { CommonModule } from '../../common/common.module';
import { env } from '../../common/config/env.instance';
import { LEITOR_DE_SESSAO } from '../../common/tenant/tenant.interceptor';
import { TenantInterceptor } from '../../common/tenant/tenant.interceptor';
import { AuthController } from './auth.controller';
import { ContasService, HashDeSenha } from './contas.service';
import { CsrfService } from './csrf.service';
import {
  ARMAZEM_DE_RECUPERACAO,
  ARMAZEM_DE_SESSAO,
  ARMAZEM_DE_TENTATIVAS,
  RecuperacaoEmMemoria,
  SessaoEmMemoria,
  TentativasEmMemoria,
} from './estado';
import { HashArgon2 } from './hash-argon2';
import { LoginService } from './login.service';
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
    { provide: ARMAZEM_DE_SESSAO, useClass: SessaoEmMemoria },
    { provide: ARMAZEM_DE_TENTATIVAS, useClass: TentativasEmMemoria },
    { provide: ARMAZEM_DE_RECUPERACAO, useClass: RecuperacaoEmMemoria },
    ContasService,
    LoginService,
    RecuperacaoService,
    CsrfService,
    SessaoService,
    { provide: LEITOR_DE_SESSAO, useExisting: SessaoService },
    { provide: APP_INTERCEPTOR, useClass: TenantInterceptor },
  ],
  exports: [SessaoService, CsrfService],
})
export class AuthModule {}
