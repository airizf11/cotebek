// cotebek/src/admin-tools/role-map.module.ts
import { Module } from '@nestjs/common';
import { DiscoveryModule } from '@nestjs/core';
import { RoleMapController } from './role-map.controller';
import { RoleMapService } from './role-map.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [DiscoveryModule, AuthModule],
  controllers: [RoleMapController],
  providers: [RoleMapService],
})
export class RoleMapModule {}
