// cotebek/src/app-settings/app-settings.controller.ts
import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
  Req,
  Res,
} from '@nestjs/common';
import { AppSettingsService } from './app-settings.service';
import { UpsertSettingDto } from './dto/upsert-setting.dto';
import { BulkUpsertSettingsDto } from './dto/bulk-upsert-settings.dto';
import { Roles } from 'src/common/decorators/roles.decorator';
import { ApiBearerAuth, ApiSecurity, ApiTags } from '@nestjs/swagger';
import { APP_ROLES } from 'src/common/constants/enums.constant';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { DualAuthGuard } from 'src/auth/dual-auth/dual-auth.guard';
import { SkipThrottle } from '@nestjs/throttler';
import { ReportThemeService } from './report-theme.service';
import { AttachmentsService } from 'src/attachments/attachments.service';
import type { Response } from 'express';

@ApiTags('App Settings')
@ApiSecurity('ApiKey')
@ApiBearerAuth('JWT')
@Controller('app-settings')
@SkipThrottle({ strict: true })
@UseGuards(DualAuthGuard, RolesGuard)
export class AppSettingsController {
  constructor(
    private readonly appSettingsService: AppSettingsService,
    private readonly reportThemeService: ReportThemeService,
    private readonly attachmentsService: AttachmentsService,
  ) {}

  @Get()
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN, APP_ROLES.STAFF)
  findAll(@Req() req: any) {
    return this.appSettingsService.findAll(req.appInfo.id);
  }

  @Get('public/branding')
  async getPublicBranding(@Req() req: any) {
    const all = await this.appSettingsService.findAll(req.appInfo.id);
    const map = all.data as Record<string, any>;
    return {
      data: {
        businessName: map.business_name ?? null,
        businessType: map.business_type ?? null,
        primaryColor: map.primary_color ?? null,
        websiteUrl: map.website_url ?? null,
        phone: map.business_phone ?? null,
        hasLogo: !!map.business_logo_attachment_id,
      },
    };
  }

  @Get('public/branding-theme')
  async getPublicBrandingTheme(@Req() req: any) {
    const data = await this.reportThemeService.resolve(req.appInfo.id);
    return { message: 'Branding theme retrieved.', data };
  }

  @Get('public/logo')
  async getPublicLogo(@Req() req: any, @Res() res: Response) {
    const attachmentId = await this.appSettingsService.getValue<string>(
      req.appInfo.id,
      'business_logo_attachment_id',
    );
    if (!attachmentId) {
      res.status(404).json({ message: 'No logo set.' });
      return;
    }
    const attachment = await this.attachmentsService.findPublicById(
      req.appInfo.id,
      attachmentId,
    );
    res.set({
      'Content-Type': attachment.mimeType,
      'Cache-Control': 'public, max-age=3600',
    });
    res.sendFile(attachment.storagePath);
  }

  @Get(':key')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN, APP_ROLES.STAFF)
  findOne(@Req() req: any, @Param('key') key: string) {
    return this.appSettingsService.findOne(req.appInfo.id, key);
  }

  @Post()
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)
  async upsert(@Req() req: any, @Body() dto: UpsertSettingDto) {
    const result = await this.appSettingsService.upsert(
      req.appInfo.id,
      dto,
      req.user?.id,
      req.ip,
    );
    this.reportThemeService.invalidate(req.appInfo.id);
    return result;
  }

  @Post('bulk')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)
  async bulkUpsert(@Req() req: any, @Body() dto: BulkUpsertSettingsDto) {
    const result = await this.appSettingsService.bulkUpsert(
      req.appInfo.id,
      dto,
      req.user?.id,
      req.ip,
    );
    this.reportThemeService.invalidate(req.appInfo.id);
    return result;
  }

  @Delete(':key')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)
  remove(@Req() req: any, @Param('key') key: string) {
    return this.appSettingsService.remove(
      req.appInfo.id,
      key,
      req.user?.id,
      req.ip,
    );
  }
}
