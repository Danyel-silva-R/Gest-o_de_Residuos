import { Controller, Get, Param, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Erros } from '../../common/errors/erros';
import type { RequisicaoAutenticada } from '../../common/tenant/request-context';
import { Papeis } from '../../common/tenant/rota.decorators';
import { AuditoriaService } from './auditoria.service';

@ApiTags('audit')
@Controller('organizations/:organizationId/audit')
export class AuditoriaController {
  constructor(private readonly auditoria: AuditoriaService) {}

  @Get()
  @Papeis('ADMINISTRADOR_MUNICIPAL')
  @ApiOperation({ summary: 'Trilha de auditoria da organizacao (admin).' })
  listar(
    @Param('organizationId') _organizationId: string,
    @Req() requisicao: RequisicaoAutenticada,
  ) {
    if (!requisicao.ctx?.tenantId) {
      throw Erros.naoEncontrado('Organizacao nao encontrada.');
    }
    return this.auditoria.listar(requisicao.ctx);
  }
}
