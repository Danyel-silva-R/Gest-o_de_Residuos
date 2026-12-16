import { Module } from '@nestjs/common';
import { CommonModule } from '../../common/common.module';
import { MembrosController } from './membros.controller';
import { MembrosService } from './membros.service';

@Module({
  imports: [CommonModule],
  controllers: [MembrosController],
  providers: [MembrosService],
})
export class MembershipsModule {}
