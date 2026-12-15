import { Module } from '@nestjs/common';
import { CommonModule } from './common/common.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { OrganizationsModule } from './modules/organizations/organizations.module';
import { MembershipsModule } from './modules/memberships/memberships.module';
import { LocationsModule } from './modules/locations/locations.module';
import { AuditModule } from './modules/audit/audit.module';
import { HealthModule } from './health.module';

@Module({
  imports: [
    CommonModule,
    AuthModule,
    UsersModule,
    OrganizationsModule,
    MembershipsModule,
    LocationsModule,
    AuditModule,
    HealthModule,
  ],
})
export class AppModule {}
