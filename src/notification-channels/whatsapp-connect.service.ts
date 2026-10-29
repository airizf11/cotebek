// cotebek/src/notification-channels/whatsapp-connect.service.ts
import {
  Inject,
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppSettingsService } from 'src/app-settings/app-settings.service';
import { AUDIT_ACTIONS } from 'src/common/constants/enums.constant';
import { AuditService } from 'src/common/services/audit.service';

@Injectable()
export class WhatsappConnectService {
  constructor(
    private config: ConfigService,
    private appSettingsService: AppSettingsService,
    private auditService: AuditService,
  ) {}

  private get baseUrl(): string {
    const url = this.config.get<string>('EVOLUTION_API_URL');
    if (!url)
      throw new BadRequestException('EVOLUTION_API_URL not configured.');
    return url;
  }

  private get masterKey(): string {
    const key = this.config.get<string>('EVOLUTION_API_KEY');
    if (!key)
      throw new BadRequestException('EVOLUTION_API_KEY not configured.');
    return key;
  }

  // V1
  /* async connect(
    appId: string,
    actor?: {
      userId?: string | null;
      ipAddress?: string | null;
      telegramUserId?: string | null;
    },
  ): Promise<{ instanceName: string; qrcodeBase64: string | null }> {
    const instanceName = `app-${appId}`;

    const res = await fetch(`${this.baseUrl}/instance/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: this.masterKey },
      body: JSON.stringify({
        instanceName,
        integration: 'WHATSAPP-BAILEYS',
        qrcode: true,
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new BadRequestException(
        `Evolution API error (${res.status}): ${body}`,
      );
    }

    const data = await res.json();

    await this.appSettingsService.upsert(appId, {
      key: 'whatsapp_instance_name',
      value: instanceName,
    });

    await this.auditService.log({
      appId,
      userId: actor?.userId ?? null,
      action: AUDIT_ACTIONS.CONNECT_WHATSAPP,
      entity: 'notification_channels',
      after: {
        instanceName,
        via: actor?.telegramUserId ? 'telegram' : 'api',
        telegramUserId: actor?.telegramUserId ?? null,
      },
      ipAddress: actor?.ipAddress ?? null,
    });

    return {
      instanceName,
      qrcodeBase64: data?.qrcode?.base64 ?? null,
    };
  } */

  // V2
  async connect(
    appId: string,
    actor?: {
      userId?: string | null;
      ipAddress?: string | null;
      telegramUserId?: string | null;
    },
  ): Promise<{
    instanceName: string;
    qrcodeBase64: string | null;
    alreadyConnected: boolean;
  }> {
    const recorded = await this.appSettingsService.getValue<string>(
      appId,
      'whatsapp_instance_name',
    );
    const instanceName = recorded || `app-${appId}`;
    let mode: 'create' | 'reconnect' = 'create';
    let qrcodeBase64: string | null = null;

    if (recorded) {
      const stateRes = await fetch(
        `${this.baseUrl}/instance/connectionState/${instanceName}`,
        { headers: { apikey: this.masterKey } },
      );
      if (stateRes.ok) {
        const stateData = await stateRes.json();
        if (stateData?.instance?.state === 'open') {
          return { instanceName, qrcodeBase64: null, alreadyConnected: true };
        }
        const connectRes = await fetch(
          `${this.baseUrl}/instance/connect/${instanceName}`,
          { headers: { apikey: this.masterKey } },
        );
        if (!connectRes.ok) {
          const body = await connectRes.text().catch(() => '');
          throw new BadRequestException(
            `Evolution API error (${connectRes.status}): ${body}`,
          );
        }
        const connectData = await connectRes.json();
        qrcodeBase64 =
          connectData?.base64 ?? connectData?.qrcode?.base64 ?? null;
        mode = 'reconnect';
      } else if (stateRes.status !== 404) {
        throw new BadRequestException(
          `Evolution API error (${stateRes.status}).`,
        );
      }
    }

    if (mode === 'create') {
      const res = await fetch(`${this.baseUrl}/instance/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: this.masterKey },
        body: JSON.stringify({
          instanceName,
          integration: 'WHATSAPP-BAILEYS',
          qrcode: true,
        }),
      });
      if (!res.ok) {
        const body = await res.text().catch(() => '');
        throw new BadRequestException(
          `Evolution API error (${res.status}): ${body}`,
        );
      }
      const data = await res.json();
      qrcodeBase64 = data?.qrcode?.base64 ?? null;

      await this.appSettingsService.upsert(appId, {
        key: 'whatsapp_instance_name',
        value: instanceName,
      });
    }

    await this.auditService.log({
      appId,
      userId: actor?.userId ?? null,
      action: AUDIT_ACTIONS.CONNECT_WHATSAPP,
      entity: 'notification_channels',
      after: {
        instanceName,
        mode,
        via: actor?.telegramUserId ? 'telegram' : 'api',
        telegramUserId: actor?.telegramUserId ?? null,
      },
      ipAddress: actor?.ipAddress ?? null,
    });

    return { instanceName, qrcodeBase64, alreadyConnected: false };
  }

  async status(appId: string): Promise<{ state: string }> {
    const instanceName = await this.appSettingsService.getValue<string>(
      appId,
      'whatsapp_instance_name',
    );
    if (!instanceName) {
      throw new BadRequestException('WhatsApp not connected for this app.');
    }

    const res = await fetch(
      `${this.baseUrl}/instance/connectionState/${instanceName}`,
      { headers: { apikey: this.masterKey } },
    );

    if (!res.ok) {
      throw new BadRequestException(`Evolution API error (${res.status}).`);
    }

    const data = await res.json();
    return { state: data?.instance?.state ?? 'unknown' };
  }

  async disconnect(
    appId: string,
    actor?: {
      userId?: string | null;
      ipAddress?: string | null;
      telegramUserId?: string | null;
    },
  ): Promise<{ disconnected: boolean }> {
    const instanceName = await this.appSettingsService.getValue<string>(
      appId,
      'whatsapp_instance_name',
    );
    if (!instanceName) return { disconnected: false };

    // Logout can answer 500 even when it worked (Evolution v2.3.x), so its
    // result is ignored; the delete call below is the one that must succeed.
    await fetch(`${this.baseUrl}/instance/logout/${instanceName}`, {
      method: 'DELETE',
      headers: { apikey: this.masterKey },
    }).catch(() => undefined);

    const delRes = await fetch(
      `${this.baseUrl}/instance/delete/${instanceName}`,
      { method: 'DELETE', headers: { apikey: this.masterKey } },
    );
    if (!delRes.ok && delRes.status !== 404) {
      const body = await delRes.text().catch(() => '');
      throw new BadRequestException(
        `Evolution API error (${delRes.status}): ${body}`,
      );
    }

    await this.removeSetting(appId, 'whatsapp_instance_name', actor);
    await this.removeSetting(appId, 'wa_auto_send_order_status', actor);

    await this.auditService.log({
      appId,
      userId: actor?.userId ?? null,
      action: AUDIT_ACTIONS.DISCONNECT_WHATSAPP,
      entity: 'notification_channels',
      before: { instanceName },
      after: {
        via: actor?.telegramUserId ? 'telegram' : 'api',
        telegramUserId: actor?.telegramUserId ?? null,
      },
      ipAddress: actor?.ipAddress ?? null,
    });

    return { disconnected: true };
  }

  /** best effort: make sure the app's WhatsApp instance is open, trying to revive it when it is not */
  async ensureConnected(
    appId: string,
    opts?: { heal?: boolean },
  ): Promise<boolean> {
    const instanceName = await this.appSettingsService.getValue<string>(
      appId,
      'whatsapp_instance_name',
    );
    if (!instanceName) return false;

    const isOpen = async (): Promise<boolean> => {
      try {
        const res = await fetch(
          `${this.baseUrl}/instance/connectionState/${instanceName}`,
          {
            headers: { apikey: this.masterKey },
            signal: AbortSignal.timeout(8_000),
          },
        );
        if (!res.ok) return false;
        const data = await res.json();
        return data?.instance?.state === 'open';
      } catch {
        return false;
      }
    };

    if (await isOpen()) return true;
    if (!opts?.heal) return false;

    const steps = [
      { method: 'PUT', path: `/instance/restart/${instanceName}` },
      { method: 'GET', path: `/instance/connect/${instanceName}` },
    ];
    for (const step of steps) {
      try {
        await fetch(`${this.baseUrl}${step.path}`, {
          method: step.method,
          headers: { apikey: this.masterKey },
          signal: AbortSignal.timeout(10_000),
        });
      } catch {
        // best effort
      }
      await new Promise((r) => setTimeout(r, 8_000));
      if (await isOpen()) return true;
    }
    return false;
  }

  private async removeSetting(
    appId: string,
    key: string,
    actor?: { userId?: string | null; ipAddress?: string | null },
  ): Promise<void> {
    try {
      await this.appSettingsService.remove(
        appId,
        key,
        actor?.userId,
        actor?.ipAddress,
      );
    } catch (err) {
      if (!(err instanceof NotFoundException)) throw err;
    }
  }
}
