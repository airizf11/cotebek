// cotebek/src/notification-channels/channel-dispatcher.service.ts
import { Injectable } from '@nestjs/common';
import { NotificationChannel } from './channel.interface';
import { TelegramChannel } from './telegram.channel';
import { WhatsappChannel } from './whatsapp.channel';

@Injectable()
export class ChannelDispatcherService {
  private readonly channels: NotificationChannel[];

  constructor(
    telegramChannel: TelegramChannel,
    whatsappChannel: WhatsappChannel,
  ) {
    this.channels = [telegramChannel, whatsappChannel];
  }

  async send(
    channelKey: string,
    target: string,
    message: string,
    meta?: Record<string, string>,
  ): Promise<void> {
    const channel = this.channels.find((c) => c.key === channelKey);
    if (!channel) return;
    await channel.send(target, message, meta);
  }
}
