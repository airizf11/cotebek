// cotebek/src/attachments/attachments.controller.ts
import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Req,
  Res,
  Query,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import * as fs from 'fs';
import type { Response } from 'express';
import { DualAuthGuard } from 'src/auth/dual-auth/dual-auth.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/decorators/roles.decorator';
import { APP_ROLES } from 'src/common/constants/enums.constant';
import { AttachmentsService } from './attachments.service';
import * as path from 'path';
import { ApiBearerAuth, ApiSecurity, ApiTags } from '@nestjs/swagger';

const UPLOAD_ROOT = process.env.ATTACHMENTS_DIR ?? path.resolve('./uploads');

const MAX_FILE_SIZE = 15 * 1024 * 1024;
const ALLOWED_MIME = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
];

@ApiTags('Attachments')
@ApiSecurity('ApiKey')
@ApiBearerAuth('JWT')
@Controller('attachments')
@UseGuards(DualAuthGuard, RolesGuard)
export class AttachmentsController {
  constructor(private readonly attachmentsService: AttachmentsService) {}

  @Post()
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN, APP_ROLES.STAFF)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (req: any, _file, cb) => {
          const appId = req.appInfo.id;
          const yymmdd = new Date()
            .toISOString()
            .slice(2, 10)
            .replace(/-/g, '');
          const dir = path.join(UPLOAD_ROOT, appId, yymmdd);
          fs.mkdirSync(dir, { recursive: true });
          cb(null, dir);
        },
        filename: (_req, file, cb) => {
          const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
          cb(null, `${unique}${extname(file.originalname)}`);
        },
      }),
      limits: { fileSize: MAX_FILE_SIZE },
      fileFilter: (_req, file, cb) => {
        if (!ALLOWED_MIME.includes(file.mimetype)) {
          return cb(new BadRequestException('Unsupported file type.'), false);
        }
        cb(null, true);
      },
    }),
  )
  async upload(
    @Req() req: any,
    @UploadedFile() file: Express.Multer.File,
    @Query('note') note?: string,
  ) {
    if (!file) throw new BadRequestException('File is required.');
    return this.attachmentsService.create(
      req.appInfo.id,
      req.user.id,
      file,
      note,
      req.ip,
    );
  }

  @Get()
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN, APP_ROLES.STAFF)
  findAll(@Req() req: any) {
    return this.attachmentsService.findAll(req.appInfo.id, req.user.id);
  }

  @Get(':id/download')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN, APP_ROLES.STAFF)
  async download(
    @Req() req: any,
    @Res() res: Response,
    @Param('id') id: string,
  ) {
    const attachment = await this.attachmentsService.findOneForAccess(
      req.appInfo.id,
      req.user.id,
      id,
    );
    res.download(attachment.storagePath, attachment.originalName);
  }

  @Delete(':id')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)
  remove(@Req() req: any, @Param('id') id: string) {
    return this.attachmentsService.remove(
      req.appInfo.id,
      id,
      req.user.id,
      req.ip,
    );
  }

  @Get(':id/view')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN, APP_ROLES.STAFF)
  async view(@Req() req: any, @Res() res: Response, @Param('id') id: string) {
    const attachment = await this.attachmentsService.findOneForAccess(
      req.appInfo.id,
      req.user.id,
      id,
    );
    res.set({
      'Content-Type': attachment.mimeType,
      'Content-Disposition': `inline; filename="${attachment.originalName}"`,
      'X-Content-Type-Options': 'nosniff',
    });
    res.sendFile(attachment.storagePath);
  }
}
