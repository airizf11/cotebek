// cotebek/src/assets/assets.controller.ts
import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  Req,
  Delete,
  Param,
} from '@nestjs/common';
import {
  ApiTags,
  ApiSecurity,
  ApiBearerAuth,
  ApiResponse,
  ApiOperation,
} from '@nestjs/swagger';
import { DualAuthGuard } from '../auth/dual-auth/dual-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { APP_ROLES } from '../common/constants/enums.constant';
import { AssetsService } from './assets.service';
import { CreateAssetDto } from './dto/create-asset.dto';
import { SkipThrottle } from '@nestjs/throttler';
import { DeleteReasonDto } from 'src/common/dto/delete-reason.dto';

@ApiTags('Assets')
@ApiSecurity('ApiKey')
@ApiBearerAuth('JWT')
@Controller('assets')
@SkipThrottle({ strict: true })
@UseGuards(DualAuthGuard, RolesGuard)
export class AssetsController {
  constructor(private readonly assetsService: AssetsService) {}

  @Post()
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)
  @ApiOperation({ summary: 'Record a new asset for depreciation tracking' })
  @ApiResponse({ status: 201, description: 'Asset recorded.' })
  create(@Req() req: any, @Body() dto: CreateAssetDto) {
    return this.assetsService.create(req.appInfo.id, dto, req.user?.id, req.ip);
  }

  @Get()
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)
  @ApiOperation({ summary: 'List all recorded assets' })
  findAll(@Req() req: any) {
    return this.assetsService.findAll(req.appInfo.id);
  }

  @Delete(':id')
  @Roles(APP_ROLES.OWNER, APP_ROLES.ADMIN)
  @ApiOperation({ summary: 'Soft-delete an asset (stops future depreciation)' })
  delete(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: DeleteReasonDto,
  ) {
    return this.assetsService.delete(
      req.appInfo.id,
      id,
      dto?.reason,
      req.user?.id,
      req.ip,
    );
  }
}
