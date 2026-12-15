import { Module } from '@nestjs/common';
import { CommonModule } from '../../common/common.module';
import { AuditoriaController } from './auditoria.controller';
import { AuditoriaService } from './auditoria.service';

@Module({
  imports: [CommonModule],
  controllers: [AuditoriaController],
  providers: [AuditoriaService],
})
export class AuditModule {}
