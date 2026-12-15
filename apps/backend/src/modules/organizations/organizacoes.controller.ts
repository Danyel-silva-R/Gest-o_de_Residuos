import { Controller, Get, Param, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Erros } from '../../common/errors/erros';
import type { RequisicaoAutenticada } from '../../common/tenant/request-context';
import { Papeis, RotaPublica } from '../../common/tenant/rota.decorators';
import { OrganizacoesService } from './organizacoes.service';

@ApiTags('organizations')
@Controller('organizations')
export class OrganizacoesController {
  constructor(private readonly organizacoes: OrganizacoesService) {}

  @Get('public')
  @RotaPublica()
  @ApiOperation({ summary: 'Prefeituras ativas (consulta publica, sem sessao).' })
  publicas() {
    return this.organizacoes.listarPublicas();
  }

  /**
   * Dados da organizacao do vinculo. O `organizationId` da URL e conferido pelo
   * `TenantInterceptor` contra a sessao: outra organizacao -> 404.
   */
  @Get(':organizationId')
  @Papeis('RECEPIONISTA', 'OPERADOR', 'SECRETARIO', 'ADMINISTRADOR_MUNICIPAL')
  @ApiOperation({ summary: 'Dados da organizacao do vinculo da sessao.' })
  async detalhe(
    @Param('organizationId') _organizationId: string,
    @Req() requisicao: RequisicaoAutenticada,
  ) {
    const ctx = requisicao.ctx;
    if (!ctx?.tenantId) {
      // Vinculo municipal exigido: sem contexto resolvido, nada e devolvido.
      throw Erros.naoEncontrado('Organizacao nao encontrada.');
    }
    const organizacao = await this.organizacoes.encontrar(ctx);
    if (!organizacao) {
      throw Erros.naoEncontrado('Organizacao nao encontrada.');
    }
    return organizacao;
  }

  /**
   * Membros da organizacao. O `organizationId` da URL e conferido contra o
   * vinculo ativo pelo `TenantInterceptor`: outra organizacao -> 404.
   */
  @Get(':organizationId/members')
  @Papeis('ADMINISTRADOR_MUNICIPAL')
  @ApiOperation({ summary: 'Lista membros da propria organizacao (somente admin).' })
  membros(
    @Param('organizationId') _organizationId: string,
    @Req() requisicao: RequisicaoAutenticada,
  ) {
    if (!requisicao.ctx?.tenantId) {
      // Fail-closed: sem contexto resolvido nao existe consulta municipal.
      throw Erros.naoEncontrado('Organizacao nao encontrada.');
    }
    return this.organizacoes.listarMembros(requisicao.ctx);
  }
}
