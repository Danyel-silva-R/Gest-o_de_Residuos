import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { RotaPublica } from '../../common/tenant/rota.decorators';

/** Versao lida do `package.json` no boot (nenhum `.env` novo, nenhum banco). */
// eslint-disable-next-line @typescript-eslint/no-require-imports
const VERSAO: string = (require('../../../package.json') as { version: string }).version;

export interface RespostaDeSaude {
  status: string;
  version: string;
  uptime: number;
}

/**
 * Health publico: responde sem tocar no banco (critério da etapa 01). Fica
 * fora do prefixo `/api/v1` para ser consumido pelo healthcheck do deploy e
 * e marcado como rota publica (nao exige sessao).
 *
 * Contrato (API_HTTP.md): `{ status, version, uptime }`.
 */
@ApiTags('health')
@Controller('health')
export class HealthController {
  private readonly inicio = Date.now();

  @Get()
  @RotaPublica()
  @ApiOperation({ summary: 'Liveness: 200 sem depender do banco.' })
  verificar(): RespostaDeSaude {
    return { status: 'ok', version: VERSAO, uptime: Math.round((Date.now() - this.inicio) / 1000) };
  }
}
