import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CommonModule } from '../../common/common.module';
import { DecisoesController } from './decisoes.controller';
import { DecisoesService } from './decisoes.service';
import { LimiteDeSolicitacoes } from './limite-de-solicitacoes';
import { SolicitacoesController } from './solicitacoes.controller';
import { SolicitacoesService } from './solicitacoes.service';

/**
 * O `ARMAZEM_DE_TENTATIVAS` vive no `AuthModule` (contrato de sessao/CSRF), e o
 * modulo nao o exporta: importar `AuthModule` aqui e o caminho suportado para
 * reusar o MESMO armazem no rate limit do POST — e nao duas contagens separadas
 * em memoria. O `AuthModule` ja tem `APP_INTERCEPTOR`; nenhum provider novo
 * duplicado entra por causa disso.
 */
@Module({
  imports: [CommonModule, AuthModule],
  controllers: [SolicitacoesController, DecisoesController],
  providers: [SolicitacoesService, DecisoesService, LimiteDeSolicitacoes],
})
export class RequestsModule {}
