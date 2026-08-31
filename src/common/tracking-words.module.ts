// cotebek/src/common/tracking-words.module.ts
import { Module } from '@nestjs/common';
import { TrackingWordsService } from './services/tracking-words.service';

@Module({
  providers: [TrackingWordsService],
  exports: [TrackingWordsService],
})
export class TrackingWordsModule {}
