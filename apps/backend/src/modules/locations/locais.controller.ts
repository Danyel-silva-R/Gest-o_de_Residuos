import { Controller, Get, Param, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Erros } from '../../common/errors/erros';
import type { RequisicaoAutenticada } from '../../common/tenant/request-context';
import { Papeis } from '../../common/tenant/rota.decorators';
import { LocaisService } from './locais.service';

@ApiTags('locations')
@Controller('organizations/:organizationId/neighborhoods')
export class LocaisController {
  constructor(private readonly locais: LocaisService) {}

  @Get()
  @Papeis('RECEPIONISTA', 'OPERADOR', 'SECRETARIO', 'ADMINISTRADOR_MUNICIPAL')
  @ApiOperation({ summary: 'Bairros da organizacao (tenant do vinculo).' })
  bairros(
    @Param('organizationId') _organizationId: string,
    @Req() requisicao: RequisicaoAutenticada,
  ) {
    if (!requisicao.ctx?.tenantId) {
      throw Erros.naoEncontrado('Organizacao nao encontrada.');
    }
    return this.locais.listarBairros(requisicao.ctx);
  }
}
