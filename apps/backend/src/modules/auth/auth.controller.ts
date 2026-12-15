import { Body, Controller, Get, Post, Req, Res } from '@nestjs/common';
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
import { RecuperacaoService } from './recuperacao.service';
import { SessaoService } from './sessao.service';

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

    const { sessao } = await this.login.entrar(resultado.data);
    const usuario = await this.contas.buscarPorId(sessao.usuarioId);
    if (!usuario) {
      await this.contas.encerrarSessao(sessao.id);
      throw Erros.credenciaisInvalidas();
    }

    this.sessao.emitirCookies(resposta, sessao);
    void obterIp(requisicao);
    void obterUserAgent(requisicao);
    return { usuario };
  }

  @Post('logout')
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
  async solicitarRecuperacao(@Body() corpo: unknown): Promise<{ expiraEm: string }> {
    const resultado = esquemaRecuperacao.safeParse(corpo);
    if (!resultado.success) {
      throw Erros.entradaInvalida(errosDeCampo(resultado.error));
    }
    const { expiraEm } = await this.recuperacao.solicitar(resultado.data.email);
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
