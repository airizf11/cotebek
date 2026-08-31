// cotebek/src/app-submissions/app-submissions.module.ts
import { Module } from '@nestjs/common';
import { AppSubmissionsController } from './app-submissions.controller';
import { AppSubmissionsService } from './app-submissions.service';

@Module({
  controllers: [AppSubmissionsController],
  providers: [AppSubmissionsService],
})
export class AppSubmissionsModule {}
