import { Controller, Get, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Erros } from '../../common/errors/erros';
import type { RequisicaoAutenticada } from '../../common/tenant/request-context';
import { EscopoDoCidadao } from '../../common/tenant/rota.decorators';
import { UsuariosService } from './usuarios.service';

@ApiTags('users')
@Controller('me')
export class UsuariosController {
  constructor(private readonly usuarios: UsuariosService) {}

  /**
   * Dados do usuario da sessao. Escopo do cidadao: o `usuarioId` vem SEMPRE da
   * sessao, nunca do corpo/query — e `usuario` e tabela global (P-06).
   */
  @Get()
  @EscopoDoCidadao()
  @ApiOperation({ summary: 'Dados do usuario autenticado (sem hash de senha).' })
  async meuPerfil(@Req() requisicao: RequisicaoAutenticada) {
    const usuarioId = requisicao.sessao?.usuarioId;
    if (!usuarioId) {
      throw Erros.naoAutenticado();
    }
    const perfil = await this.usuarios.perfil(usuarioId);
    if (!perfil) {
      throw Erros.naoAutenticado();
    }
    return perfil;
  }
}
