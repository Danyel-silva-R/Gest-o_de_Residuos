import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, Res } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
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
import { LimiteDeCadastro } from './limite-de-cadastro';
import { RecuperacaoService } from './recuperacao.service';
import { SessaoService } from './sessao.service';

/** Resposta de `POST /auth/password-reset`: so o prazo, nunca a credencial. */
export interface RespostaDeRecuperacao {
  expiraEm: string;
}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly contas: ContasService,
    private readonly login: LoginService,
    private readonly recuperacao: RecuperacaoService,
    private readonly sessao: SessaoService,
    private readonly limiteDeCadastro: LimiteDeCadastro,
  ) {}

  @Post('register')
  @RotaPublica()
  @ApiOperation({ summary: 'Cadastro de usuario (cidadao ou futuro membro).' })
  async cadastrar(
    @Body() corpo: unknown,
    @Req() requisicao: RequisicaoAutenticada,
    @Res({ passthrough: true }) _resposta: RespostaHttp,
  ): Promise<UsuarioAutenticado> {
    // R5: a cota vale para cadastros VALIDOS (os que gastam Argon2id). O corpo
    // e validado antes: cinco POSTs malformados de um IP compartilhado (NAT,
    // operadora movel) nao podiam bloquear o cadastro de todo mundo.
    const resultado = esquemaCadastro.safeParse(corpo);
    if (!resultado.success) {
      // Corpo invalido quase nao custa: conta num limite mais largo, para a
      // rota ainda ter um teto.
      await this.limiteDeCadastro.consumirInvalido(obterIp(requisicao));
      throw Erros.entradaInvalida(errosDeCampo(resultado.error));
    }
    await this.limiteDeCadastro.consumir(obterIp(requisicao));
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
      // C4: o contador de falhas e por (e-mail, IP) e por IP.
      ip: obterIp(requisicao),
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
    const { expiraEm } = await this.recuperacao.solicitar(resultado.data.email);
    // C1: a resposta NUNCA carrega o token. O service o entrega por fora da
    // HTTP (arquivo em dev, provedor de e-mail em producao — P-03).
    return { expiraEm: expiraEm.toISOString() };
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
