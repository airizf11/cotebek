// cotebek/src/cash-closings/cash-closings.module.ts
import { Module } from '@nestjs/common';
import { CashClosingsController } from './cash-closings.controller';
import { CashClosingsService } from './cash-closings.service';
import { AuthModule } from 'src/auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [CashClosingsController],
  providers: [CashClosingsService],
})
export class CashClosingsModule {}
