// cotebek/src/admin-tools/role-map.controller.ts
import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SuperadminGuard } from '../common/guards/superadmin.guard';
import { RoleMapService } from './role-map.service';

@ApiTags('Admin Tools')
@ApiBearerAuth('JWT')
@Controller('admin/role-map')
@UseGuards(JwtAuthGuard, SuperadminGuard)
export class RoleMapController {
  constructor(private roleMapService: RoleMapService) {}

  @Get()
  @ApiOperation({
    summary:
      'Introspect @Roles()/@Public() across all controllers (superadmin only)',
  })
  getRoleMap() {
    return {
      message: 'Role map retrieved.',
      data: this.roleMapService.build(),
    };
  }
}
