// cotebek/src/notification-channels/channel.interface.ts
export interface NotificationChannel {
  readonly key: string; // 'telegram', 'email', dst
  // send(target: string, message: string): Promise<void>;
  send(
    target: string,
    message: string,
    meta?: Record<string, string>,
  ): Promise<void>;
}
