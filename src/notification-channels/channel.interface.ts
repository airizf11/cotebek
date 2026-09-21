// cotebek/src/notification-channels/channel.interface.ts
export interface NotificationChannel {
  readonly key: string; // 'telegram', 'email', dst
  send(target: string, message: string): Promise<void>;
}
