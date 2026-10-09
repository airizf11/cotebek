// cotebek/src/cash-closings/cash-closings.controller.ts
import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiSecurity, ApiTags } from '@nestjs/swagger';
import { DualAuthGuard } from 'src/auth/dual-auth/dual-auth.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/decorators/roles.decorator';
import { APP_ROLES } from 'src/common/constants/enums.constant';
import { CashClosingsService } from './cash-closings.service';
import { CreateCashClosingDto } from './dto/create-cash-closing.dto';

@ApiTags('Cash Closings')
@ApiSecurity('ApiKey')
@ApiBearerAuth('JWT')
@Controller('cash-closings')
@UseGuards(DualAuthGuard, RolesGuard)
export class CashClosingsController {
  constructor(private readonly cashClosingsService: CashClosingsService) {}

  @Get('preview')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN, APP_ROLES.STAFF)
  preview(
    @Req() req: any,
    @Query('periodStart') periodStart: string,
    @Query('periodEnd') periodEnd: string,
  ) {
    return this.cashClosingsService.preview(
      req.appInfo.id,
      periodStart,
      periodEnd,
    );
  }

  @Post()
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN, APP_ROLES.STAFF)
  create(@Req() req: any, @Body() dto: CreateCashClosingDto) {
    return this.cashClosingsService.create(req.appInfo.id, dto, req.user?.id);
  }

  @Get()
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN, APP_ROLES.STAFF)
  findAll(@Req() req: any) {
    return this.cashClosingsService.findAll(req.appInfo.id);
  }
}
