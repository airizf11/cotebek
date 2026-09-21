// cotebek/src/app-submissions/app-submissions.module.ts
import { Module } from '@nestjs/common';
import { AppSubmissionsController } from './app-submissions.controller';
import { AppSubmissionsService } from './app-submissions.service';
import { AuthModule } from 'src/auth/auth.module';
import { AuditModule } from 'src/common/audit.module';

@Module({
  imports: [AuthModule, AuditModule],
  controllers: [AppSubmissionsController],
  providers: [AppSubmissionsService],
})
export class AppSubmissionsModule {}
