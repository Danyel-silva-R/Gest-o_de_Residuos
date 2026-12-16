import { Body, Controller, HttpCode, HttpStatus, Post, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Erros } from '../../common/errors/erros';
import type { RequisicaoAutenticada } from '../../common/tenant/request-context';
import { Papeis } from '../../common/tenant/rota.decorators';
import { MembrosService, type ConviteDeMembro } from './membros.service';

const PAPEIS_ACEITOS: ConviteDeMembro['papel'][] = [
  'RECEPIONISTA',
  'OPERADOR',
  'SECRETARIO',
  'ADMINISTRADOR_MUNICIPAL',
];

@ApiTags('memberships')
@Controller('organizations/:organizationId/members')
export class MembrosController {
  constructor(private readonly membros: MembrosService) {}

  /**
   * Convite (somente admin). O tenant vem do vinculo da sessao; o
   * `organizationId` da URL so e aceito quando coincide (senao 404).
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Papeis('ADMINISTRADOR_MUNICIPAL')
  @ApiOperation({ summary: 'Convida um usuario para a organizacao (admin).' })
  convidar(@Body() corpo: unknown, @Req() requisicao: RequisicaoAutenticada) {
    const dados = (corpo ?? {}) as { email?: unknown; papel?: unknown };
    const email = typeof dados.email === 'string' ? dados.email.trim().toLowerCase() : '';
    const papel = dados.papel as ConviteDeMembro['papel'];
    const problemas: { field: string; message: string }[] = [];
    if (!email.includes('@')) {
      problemas.push({ field: 'email', message: 'e-mail invalido' });
    }
    if (!PAPEIS_ACEITOS.includes(papel)) {
      problemas.push({ field: 'papel', message: 'papel invalido' });
    }
    if (problemas.length > 0) {
      throw Erros.entradaInvalida(problemas);
    }
    if (!requisicao.ctx) {
      throw Erros.naoEncontrado('Organizacao nao encontrada.');
    }
    return this.membros.convidar(requisicao.ctx, { email, papel });
  }
}
