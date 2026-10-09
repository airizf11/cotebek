// cotebek/src/attachments/attachments.module.ts
import { Module } from '@nestjs/common';
import { AttachmentsService } from './attachments.service';
import { AttachmentsController } from './attachments.controller';
import { AuditModule } from 'src/common/audit.module';
import { AuthModule } from 'src/auth/auth.module';

@Module({
  imports: [AuditModule, AuthModule],
  controllers: [AttachmentsController],
  providers: [AttachmentsService],
  exports: [AttachmentsService],
})
export class AttachmentsModule {}
