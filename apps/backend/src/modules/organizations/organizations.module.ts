import { Module } from '@nestjs/common';
import { CommonModule } from '../../common/common.module';
import { OrganizacoesController } from './organizacoes.controller';
import { OrganizacoesService } from './organizacoes.service';

@Module({
  imports: [CommonModule],
  controllers: [OrganizacoesController],
  providers: [OrganizacoesService],
})
export class OrganizationsModule {}
