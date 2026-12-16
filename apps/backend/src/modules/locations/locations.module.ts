import { Module } from '@nestjs/common';
import { CommonModule } from '../../common/common.module';
import { LocaisController } from './locais.controller';
import { LocaisService } from './locais.service';

@Module({
  imports: [CommonModule],
  controllers: [LocaisController],
  providers: [LocaisService],
})
export class LocationsModule {}
