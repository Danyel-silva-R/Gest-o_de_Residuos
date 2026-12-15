import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, Res } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { env } from '../../common/config/env.instance';
import { Erros } from '../../common/errors/erros';
import {
  obterIp,
  obterUserAgent,
  type RequisicaoAutenticada,
  type RespostaHttp,
} from '../../common/tenant/request-context';
import { RotaPublica } from '../../common/tenant/rota.decorators';
import { ContasService, type UsuarioAutenticado } from './contas.service';
import {
  errosDeCampo,
  esquemaCadastro,
  esquemaConfirmacao,
  esquemaLogin,
  esquemaRecuperacao,
} from './dto';
import { LoginService } from './login.service';
import { RecuperacaoService } from './recuperacao.service';
import { SessaoService } from './sessao.service';

/** Resposta de `POST /auth/password-reset`: prazo sempre; credencial so em `dev`. */
export interface RespostaDeRecuperacao {
  expiraEm: string;
  /** Credencial de troca de senha — existe APENAS com `APP_ENV=dev` (P-03). */
  devToken?: string;
}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly contas: ContasService,
    private readonly login: LoginService,
    private readonly recuperacao: RecuperacaoService,
    private readonly sessao: SessaoService,
  ) {}

  @Post('register')
  @RotaPublica()
  @ApiOperation({ summary: 'Cadastro de usuario (cidadao ou futuro membro).' })
  async cadastrar(
    @Body() corpo: unknown,
    @Res({ passthrough: true }) _resposta: RespostaHttp,
  ): Promise<UsuarioAutenticado> {
    const resultado = esquemaCadastro.safeParse(corpo);
    if (!resultado.success) {
      throw Erros.entradaInvalida(errosDeCampo(resultado.error));
    }
    return this.contas.cadastrar(resultado.data);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @RotaPublica()
  @ApiOperation({ summary: 'Login: cookie HttpOnly + cookie de CSRF.' })
  async entrar(
    @Body() corpo: unknown,
    @Req() requisicao: RequisicaoAutenticada,
    @Res({ passthrough: true }) resposta: RespostaHttp,
  ): Promise<{ usuario: UsuarioAutenticado }> {
    const resultado = esquemaLogin.safeParse(corpo);
    if (!resultado.success) {
      throw Erros.entradaInvalida(errosDeCampo(resultado.error));
    }

    const { sessao } = await this.login.entrar(resultado.data, {
      organizacao: resultado.data.organization ?? null,
    });
    const usuario = await this.contas.buscarPorId(sessao.usuarioId);
    if (!usuario) {
      await this.contas.encerrarSessao(sessao.id);
      throw Erros.credenciaisInvalidas();
    }

    const tokenCsrf = this.sessao.emitirCookies(resposta, sessao);
    resposta.setHeader('X-CSRF-Token', tokenCsrf);
    void obterIp(requisicao);
    void obterUserAgent(requisicao);
    return { usuario };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @RotaPublica()
  @ApiOperation({ summary: 'Logout: invalida a sessao do cookie.' })
  async sair(
    @Req() requisicao: RequisicaoAutenticada,
    @Res({ passthrough: true }) resposta: RespostaHttp,
  ): Promise<{ encerrada: boolean }> {
    const sessao = requisicao.sessao;
    if (sessao) {
      await this.contas.encerrarSessao(sessao.id);
    }
    this.sessao.limparCookies(resposta);
    return { encerrada: sessao !== undefined };
  }

  @Post('password-reset')
  @RotaPublica()
  @ApiOperation({ summary: 'Solicita o token de recuperacao de senha.' })
  async solicitarRecuperacao(@Body() corpo: unknown): Promise<RespostaDeRecuperacao> {
    const resultado = esquemaRecuperacao.safeParse(corpo);
    if (!resultado.success) {
      throw Erros.entradaInvalida(errosDeCampo(resultado.error));
    }
    const { token, expiraEm } = await this.recuperacao.solicitar(resultado.data.email);
    // Nao ha envio de e-mail nesta etapa (P-03). Em producao a resposta traz SO
    // o prazo: o token vai pelo provedor de e-mail, nunca pela HTTP. Fora de
    // producao ele volta como `devToken` — nome que denuncia o risco, e apenas
    // em `APP_ENV=dev` (teste/homologacao ficam sem token, como producao).
    const corpoBase = { expiraEm: expiraEm.toISOString() };
    return env.appEnv === 'dev' ? { ...corpoBase, devToken: token } : corpoBase;
  }

  @Post('password-reset/confirm')
  @RotaPublica()
  @ApiOperation({ summary: 'Confirma a troca de senha com o token (uso unico).' })
  async confirmarRecuperacao(@Body() corpo: unknown): Promise<{ alterada: boolean }> {
    const resultado = esquemaConfirmacao.safeParse(corpo);
    if (!resultado.success) {
      throw Erros.entradaInvalida(errosDeCampo(resultado.error));
    }
    await this.recuperacao.confirmar(resultado.data.token, resultado.data.senha);
    return { alterada: true };
  }

  @Get('csrf')
  @RotaPublica()
  @ApiOperation({ summary: 'Emite o cookie CSRF para uma sessao anonima.' })
  emitirCsrf(@Res({ passthrough: true }) resposta: RespostaHttp): { ok: boolean } {
    this.sessao.renovarCsrf(resposta);
    return { ok: true };
  }
}
