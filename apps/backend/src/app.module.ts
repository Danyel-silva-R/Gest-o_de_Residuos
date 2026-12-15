import { Module } from '@nestjs/common';
import { CommonModule } from './common/common.module';
import { AuthModule } from './modules/auth/auth.module';
import { HealthModule } from './health.module';

@Module({
  imports: [CommonModule, AuthModule, HealthModule],
})
export class AppModule {}
