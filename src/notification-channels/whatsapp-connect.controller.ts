// cotebek/src/notification-channels/whatsapp-connect.controller.ts
import { Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { DualAuthGuard } from 'src/auth/dual-auth/dual-auth.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/decorators/roles.decorator';
import { APP_ROLES } from 'src/common/constants/enums.constant';
import { WhatsappConnectService } from './whatsapp-connect.service';

@Controller('notification-channels/whatsapp')
@UseGuards(DualAuthGuard, RolesGuard)
export class WhatsappConnectController {
  constructor(
    private readonly whatsappConnectService: WhatsappConnectService,
  ) {}

  @Post('connect')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)

  /* connect(@Req() req: any) {
    // return this.whatsappConnectService.connect(req.appInfo.id);
    return this.whatsappConnectService.connect(req.appInfo.id, { */
  async connect(@Req() req: any) {
    const data = await this.whatsappConnectService.connect(req.appInfo.id, {
      userId: req.user?.id,
      ipAddress: req.ip,
    });
    return { message: 'WhatsApp connection requested.', data };
  }

  @Post('disconnect')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)

  /* disconnect(@Req() req: any) {
    return this.whatsappConnectService.disconnect(req.appInfo.id, { */
  async disconnect(@Req() req: any) {
    const data = await this.whatsappConnectService.disconnect(req.appInfo.id, {
      userId: req.user?.id,
      ipAddress: req.ip,
    });
    return { message: 'WhatsApp disconnect processed.', data };
  }

  @Get('status')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)

  /* status(@Req() req: any) {
    return this.whatsappConnectService.status(req.appInfo.id); */
  async status(@Req() req: any) {
    const data = await this.whatsappConnectService.status(req.appInfo.id);
    return { message: 'WhatsApp connection status retrieved.', data };
  }
}
