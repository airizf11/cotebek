// cotebek/src/api-keys/api-keys.controller.ts:
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiSecurity, ApiBearerAuth } from '@nestjs/swagger';
import { ApiKeysService } from './api-keys.service';
import { CreateApiKeyDto } from './dto/create-api-key.dto';
import { DualAuthGuard } from '../auth/dual-auth/dual-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { APP_ROLES } from '../common/constants/enums.constant';

@ApiTags('API Keys')
@ApiSecurity('ApiKey')
@ApiBearerAuth('JWT')
@Controller('api-keys')
@UseGuards(DualAuthGuard, RolesGuard)
export class ApiKeysController {
  constructor(private readonly apiKeysService: ApiKeysService) {}

  @Post()
  @Roles(APP_ROLES.OWNER)
  create(@Req() req: any, @Body() dto: CreateApiKeyDto) {
    return this.apiKeysService.create(
      req.appInfo.id,
      dto.label,
      dto.role,
      req.user?.id,
      req.ip,
    );
  }

  @Get()
  @Roles(APP_ROLES.OWNER, APP_ROLES.ADMIN)
  findAll(@Req() req: any) {
    return this.apiKeysService.findAll(req.appInfo.id);
  }

  @Delete(':id')
  @Roles(APP_ROLES.OWNER)
  revoke(@Req() req: any, @Param('id') id: string) {
    return this.apiKeysService.revoke(req.appInfo.id, id, req.user?.id, req.ip);
  }
}
