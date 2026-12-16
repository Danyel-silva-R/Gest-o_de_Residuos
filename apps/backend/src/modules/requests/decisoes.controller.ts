import { Body, Controller, HttpCode, HttpStatus, Param, Post, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Erros } from '../../common/errors/erros';
import {
  obterIp,
  obterUserAgent,
  type RequisicaoAutenticada,
} from '../../common/tenant/request-context';
import { Papeis } from '../../common/tenant/rota.decorators';
import { ehUuid } from '../../common/tenant/scope.rules';
import { DecisoesService } from './decisoes.service';
import {
  esquemaAprovacao,
  esquemaRejeicao,
  validarEntrada,
  type DadosAprovacao,
  type DadosRejeicao,
} from './solicitacoes.dto';

/**
 * Decisao do recepcionista (API_HTTP.md E4). O `:organizationId` da URL e
 * conferido contra o vinculo pelo `TenantInterceptor` (outra organizacao: 404;
 * organizacao inativa ou papel fora da lista: 403; escrita sem CSRF: 403 —
 * tudo antes do controller). Aqui o tenant vem SEMPRE de `ctx`.
 *
 * Acoes sao rotas NOMEADAS (`/approve`, `/reject`), nunca `PATCH` com `status`
 * no corpo (E6): o status de destino e do servidor.
 */
@ApiTags('requests')
@Controller('organizations/:organizationId/requests/:requestId')
export class DecisoesController {
  constructor(private readonly decisoes: DecisoesService) {}

  @Post('approve')
  @HttpCode(HttpStatus.OK)
  @Papeis('RECEPIONISTA', 'OPERADOR', 'SECRETARIO', 'ADMINISTRADOR_MUNICIPAL')
  @ApiOperation({
    summary: 'Aprova a solicitacao: APROVADA com estoque, EM_FILA sem estoque.',
  })
  aprovar(
    @Param('organizationId') _organizationId: string,
    @Param('requestId') requestId: string,
    @Body() corpo: unknown,
    @Req() requisicao: RequisicaoAutenticada,
  ) {
    const dados: DadosAprovacao = validarEntrada(esquemaAprovacao, corpo ?? {});
    return this.decisoes.aprovar(
      this.contextoMunicipal(requisicao),
      this.idDaSolicitacao(requestId),
      dados,
      autor(requisicao),
    );
  }

  @Post('reject')
  @HttpCode(HttpStatus.OK)
  @Papeis('RECEPIONISTA', 'OPERADOR', 'SECRETARIO', 'ADMINISTRADOR_MUNICIPAL')
  @ApiOperation({ summary: 'Rejeita a solicitacao (motivo obrigatorio).' })
  rejeitar(
    @Param('organizationId') _organizationId: string,
    @Param('requestId') requestId: string,
    @Body() corpo: unknown,
    @Req() requisicao: RequisicaoAutenticada,
  ) {
    const dados: DadosRejeicao = validarEntrada(esquemaRejeicao, corpo ?? {});
    return this.decisoes.rejeitar(
      this.contextoMunicipal(requisicao),
      this.idDaSolicitacao(requestId),
      dados,
      autor(requisicao),
    );
  }

  /** Fail-closed: sem tenant e sem usuario no contexto nao existe decisao. */
  private contextoMunicipal(requisicao: RequisicaoAutenticada) {
    const ctx = requisicao.ctx;
    if (!ctx?.tenantId || !ctx.userId) {
      throw Erros.proibido();
    }
    return ctx;
  }

  /** Id malformado e inexistente do ponto de vista da organizacao: 404. */
  private idDaSolicitacao(requestId: string): string {
    if (!ehUuid(requestId)) {
      throw Erros.naoEncontrado('Solicitacao nao encontrada.');
    }
    return requestId;
  }
}

function autor(requisicao: RequisicaoAutenticada) {
  return { ip: obterIp(requisicao), userAgent: obterUserAgent(requisicao) };
}
