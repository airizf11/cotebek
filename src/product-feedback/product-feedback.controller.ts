// cotebek/src/product-feedback/product-feedback.controller.ts
import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiSecurity, ApiTags } from '@nestjs/swagger';
import { DualAuthGuard } from 'src/auth/dual-auth/dual-auth.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/decorators/roles.decorator';
import { APP_ROLES } from 'src/common/constants/enums.constant';
import { ProductFeedbackService } from './product-feedback.service';
import { CreateProductFeedbackDto } from './dto/create-product-feedback.dto';

@ApiTags('Product Feedback')
@ApiSecurity('ApiKey')
@ApiBearerAuth('JWT')
@Controller('product-feedback')
@UseGuards(DualAuthGuard, RolesGuard)
export class ProductFeedbackController {
  constructor(private readonly service: ProductFeedbackService) {}

  @Post()
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN, APP_ROLES.STAFF)
  create(@Req() req: any, @Body() dto: CreateProductFeedbackDto) {
    return this.service.create(
      req.appInfo.id,
      req.user.id,
      req.user.role,
      dto,
      req.ip,
    );
  }

  @Get('mine')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN, APP_ROLES.STAFF)
  findMine(@Req() req: any) {
    return this.service.findMine(req.user.id);
  }

  @Get('business')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)
  findForBusiness(@Req() req: any) {
    return this.service.findForBusiness(req.appInfo.id);
  }

  @Patch(':id/status')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)
  updateStatus(
    @Param('id') id: string,
    @Body() dto: { status: 'OPEN' | 'IN_PROGRESS' | 'DONE' },
  ) {
    return this.service.updateStatus(id, dto.status);
  }
}
