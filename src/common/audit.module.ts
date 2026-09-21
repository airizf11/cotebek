// cotebek/src/common/audit.module.ts
import { forwardRef, Module } from '@nestjs/common';
import { AuditService } from './services/audit.service';
// import { AppSettingsModule } from 'src/app-settings/app-settings.module';

@Module({
  // imports: [forwardRef(() => AppSettingsModule)],
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
