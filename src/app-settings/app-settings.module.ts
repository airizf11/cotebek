// cotebek/src/app-settings/app-settings.module.ts
import { forwardRef, Module } from '@nestjs/common';
import { AppSettingsController } from './app-settings.controller';
import { AppSettingsService } from './app-settings.service';
import { AuthModule } from '../auth/auth.module';
import { AuditModule } from 'src/common/audit.module';
import { ReportThemeService } from './report-theme.service';
import { AttachmentsModule } from 'src/attachments/attachments.module';

@Module({
  imports: [AuthModule, AuditModule, AttachmentsModule],
  controllers: [AppSettingsController],
  providers: [AppSettingsService, ReportThemeService],
  exports: [AppSettingsService, ReportThemeService], // ✅ export — getValue() dipakai service lain
})
export class AppSettingsModule {}
