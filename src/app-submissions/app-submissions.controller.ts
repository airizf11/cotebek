// cotebek/src/app-submissions/app-submissions.controller.ts
import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Req,
} from '@nestjs/common';
import { AppSubmissionsService } from './app-submissions.service';
import { CreateSubmissionDto } from './dto/create-submission.dto';
import { ApproveSubmissionDto } from './dto/approve-submission.dto';
import { RejectSubmissionDto } from './dto/reject-submission.dto';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { SuperadminGuard } from 'src/common/guards/superadmin.guard';
import { SetAdminUrlDto } from './dto/set-admin-url.dto';

@ApiTags('App Submissions')
@ApiBearerAuth('JWT')
@Controller('app-submissions')
@UseGuards(JwtAuthGuard)
export class AppSubmissionsController {
  constructor(private readonly appSubmissionsService: AppSubmissionsService) {}

  @Post()
  @ApiOperation({ summary: 'Submit a self-serve app request' })
  create(@Req() req: any, @Body() dto: CreateSubmissionDto) {
    return this.appSubmissionsService.create(req.user.id, dto, req.ip);
  }

  @Get('me')
  @ApiOperation({ summary: 'Check my own submission status' })
  getMyStatus(@Req() req: any) {
    return this.appSubmissionsService.getMyStatus(req.user.id);
  }

  // Catatan: endpoint di bawah ini idealnya di-guard peran "superadmin" khusus,
  // bukan APP_ROLES biasa (yang scoped per-app). Lihat catatan di bawah.
  @Get('pending')
  @UseGuards(SuperadminGuard)
  @ApiOperation({ summary: '[Internal] List all pending submissions' })
  findAllPending() {
    return this.appSubmissionsService.findAllPending();
  }

  @Post(':id/approve')
  @UseGuards(SuperadminGuard)
  @ApiOperation({ summary: '[Internal] Approve a submission' })
  approve(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: ApproveSubmissionDto,
  ) {
    return this.appSubmissionsService.approve(id, req.user.id, dto, req.ip);
  }

  @Post(':id/reject')
  @UseGuards(SuperadminGuard)
  @ApiOperation({ summary: '[Internal] Reject a submission' })
  reject(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: RejectSubmissionDto,
  ) {
    return this.appSubmissionsService.reject(id, req.user.id, dto, req.ip);
  }

  @Post(':id/admin-url')
  @UseGuards(SuperadminGuard)
  setAdminUrl(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: SetAdminUrlDto,
  ) {
    return this.appSubmissionsService.setAdminUrl(
      id,
      dto.adminUrl,
      req.user.id,
      req.ip,
    );
  }
}
