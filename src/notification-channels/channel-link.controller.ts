// cotebek/src/notification-channels/channel-link.controller.ts
import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { DualAuthGuard } from 'src/auth/dual-auth/dual-auth.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/decorators/roles.decorator';
import { APP_ROLES } from 'src/common/constants/enums.constant';
import { ChannelLinkService } from './channel-link.service';

@Controller('notification-channels')
@UseGuards(DualAuthGuard, RolesGuard)
export class ChannelLinkController {
  constructor(private channelLinkService: ChannelLinkService) {}

  @Post('link-code')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)
  createLinkCode(@Req() req: any, @Body() dto: { channel: string }) {
    return this.channelLinkService.createLinkCode(req.appInfo.id, dto.channel);
  }
}
