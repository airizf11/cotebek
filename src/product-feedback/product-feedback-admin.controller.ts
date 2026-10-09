// cotebek/src/product-feedback/product-feedback-admin.controller.ts
import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';
import { SuperadminGuard } from 'src/common/guards/superadmin.guard';
import { ProductFeedbackService } from './product-feedback.service';

@Controller('product-feedback')
export class ProductFeedbackAdminController {
  constructor(
    private readonly service: ProductFeedbackService,
    private config: ConfigService,
  ) {}

  @Get('cote')
  @UseGuards(JwtAuthGuard, SuperadminGuard)
  findForCote() {
    return this.service.findForCote();
  }

  @Patch(':id/reveal')
  @UseGuards(JwtAuthGuard, SuperadminGuard)
  reveal(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: { reason: string },
  ) {
    return this.service.reveal(id, dto.reason, req.user.id);
  }

  @Post('gform')
  submitFromForm(
    @Headers('x-feedback-key') key: string,
    @Body()
    body: {
      email?: string;
      ratings?: Record<string, number>;
      message?: string;
    },
  ) {
    const expected = this.config.get<string>('FEEDBACK_GFORM_API_KEY');
    if (!expected || key !== expected) {
      throw new UnauthorizedException('Invalid feedback key.');
    }
    return this.service.createFromForm(body);
  }
}
