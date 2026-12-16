import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ErroDeAplicacao, Erros } from '../../common/errors/erros';
import {
  obterIp,
  obterUserAgent,
  type RequisicaoAutenticada,
} from '../../common/tenant/request-context';
import { EscopoDoCidadao } from '../../common/tenant/rota.decorators';
import { ehUuid } from '../../common/tenant/scope.rules';
import { esquemaCriacao, esquemaListagem, validarEntrada } from './solicitacoes.dto';
import { LimiteDeSolicitacoes } from './limite-de-solicitacoes';
import { SolicitacoesService } from './solicitacoes.service';

/**
 * Rotas do cidadao (API_HTTP.md E3). `@EscopoDoCidadao()` resolve
 * `req.ctx = { scope: 'citizen', userId }` a partir da sessao e recusa sem
 * sessao (401); o `TenantInterceptor`, registrado globalmente, ainda exige o
 * CSRF de toda escrita (403). O usuario vem SEMPRE de `ctx`.
 */
@ApiTags('requests')
@Controller('citizen/requests')
export class SolicitacoesController {
  constructor(
    private readonly solicitacoes: SolicitacoesService,
    private readonly rateLimit: LimiteDeSolicitacoes,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @EscopoDoCidadao()
  @ApiOperation({ summary: 'Cria a solicitacao do cidadao (nasce PENDENTE).' })
  async criar(@Body() corpo: unknown, @Req() requisicao: RequisicaoAutenticada) {
    const usuarioId = this.usuarioDaSessao(requisicao);
    const dados = validarEntrada(esquemaCriacao, corpo);
    // D12: o tenant do pedido e o `organizationId` do CORPO (organizacao
    // ATIVA, conferida no servico) — nao o `ctx` da sessao, que so serve para
    // as leituras. Por isso o POST nao aceita `?organizationId=`: o cliente nao
    // escolhe o tenant da sessao, so o destino do pedido, que o banco valida.
    await this.rateLimit.consumir(usuarioId);
    try {
      return await this.solicitacoes.criar(usuarioId, dados, {
        ip: obterIp(requisicao),
        userAgent: obterUserAgent(requisicao),
      });
    } catch (erro) {
      // Recusa por organizacao/bairro invalido consome um teto CURTO: quem
      // varre organizacoes bate nele rapido, sem gastar a cota de pedidos
      // validos (o 201/404 enumeira; ver `LimiteDeSolicitacoes`).
      if (erro instanceof ErroDeAplicacao && erro.httpStatus === HttpStatus.NOT_FOUND) {
        await this.rateLimit.consumirRecusada(usuarioId);
      }
      throw erro;
    }
  }

  @Get()
  @EscopoDoCidadao()
  @ApiOperation({ summary: 'Lista as solicitacoes do proprio cidadao.' })
  listar(@Query() consulta: unknown, @Req() requisicao: RequisicaoAutenticada) {
    const filtro = validarEntrada(esquemaListagem, consulta);
    return this.solicitacoes.listar(
      this.usuarioDaSessao(requisicao),
      requisicao.ctx?.tenantId ?? null,
      filtro,
    );
  }

  @Get(':id')
  @EscopoDoCidadao()
  @ApiOperation({ summary: 'Detalhe de uma solicitacao do proprio cidadao (404 para as demais).' })
  detalhe(@Param('id') id: string, @Req() requisicao: RequisicaoAutenticada) {
    const usuarioId = this.usuarioDaSessao(requisicao);
    if (!ehUuid(id)) {
      // Falha-closed: id malformado e inexistente do ponto de vista do cidadao.
      throw Erros.naoEncontrado('Solicitacao nao encontrada.');
    }
    return this.solicitacoes.detalhe(usuarioId, [requisicao.ctx?.tenantId ?? null], id);
  }

  /** Fail-closed: sem `ctx` do cidadao nao existe solicitacao a ler ou gravar. */
  private usuarioDaSessao(requisicao: RequisicaoAutenticada): string {
    const usuarioId = requisicao.ctx?.userId;
    if (!usuarioId || requisicao.ctx?.scope !== 'citizen') {
      throw Erros.naoAutenticado();
    }
    return usuarioId;
  }
}
