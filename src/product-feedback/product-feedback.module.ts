// cotebek/src/product-feedback/product-feedback.module.ts
import { Module } from '@nestjs/common';
import { ProductFeedbackController } from './product-feedback.controller';
import { ProductFeedbackAdminController } from './product-feedback-admin.controller';
import { ProductFeedbackService } from './product-feedback.service';
import { AuthModule } from 'src/auth/auth.module';
import { AuditModule } from 'src/common/audit.module';

@Module({
  imports: [AuthModule, AuditModule],
  controllers: [ProductFeedbackController, ProductFeedbackAdminController],
  providers: [ProductFeedbackService],
})
export class ProductFeedbackModule {}
