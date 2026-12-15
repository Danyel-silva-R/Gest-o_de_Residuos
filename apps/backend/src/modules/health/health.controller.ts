import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { RotaPublica } from '../../common/tenant/rota.decorators';

/**
 * Health publico: responde sem tocar no banco (critério da etapa 01). Fica
 * fora do prefixo `/api/v1` para ser consumido pelo healthcheck do deploy e
 * e marcado como rota publica (nao exige sessao).
 */
@ApiTags('health')
@Controller('health')
export class HealthController {
  private readonly inicio = Date.now();

  @Get()
  @RotaPublica()
  @ApiOperation({ summary: 'Liveness: 200 sem depender do banco.' })
  verificar(): { status: string; uptime: number } {
    return { status: 'ok', uptime: Math.round((Date.now() - this.inicio) / 1000) };
  }
}
