// cotebek/src/agent/agent-webhook.service.ts
import { Injectable, Logger } from '@nestjs/common';
import * as crypto from 'crypto';
import { AppSettingsService } from 'src/app-settings/app-settings.service';
import { SETTINGS_KEYS } from 'src/common/constants/settings.constant';

export interface AgentWebhookPayload {
  eventType: string;
  entity: string;
  entityId?: string | null;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
}

@Injectable()
export class AgentWebhookService {
  private readonly logger = new Logger(AgentWebhookService.name);

  constructor(private appSettingsService: AppSettingsService) {}

  async push(appId: string, payload: AgentWebhookPayload): Promise<void> {
    try {
      const url = await this.appSettingsService.getValue<string>(
        appId,
        SETTINGS_KEYS.HERMES_WEBHOOK_URL,
      );
      if (!url) return;

      if (!this.isAllowedUrl(url)) {
        this.logger.warn(`Agent webhook URL not allowed for app ${appId}`);
        return;
      }

      const enabled = await this.appSettingsService.getValue<boolean>(
        appId,
        SETTINGS_KEYS.HERMES_WEBHOOK_ENABLED,
        true,
      );
      if (!enabled) return;

      const secret = await this.appSettingsService.getValue<string>(
        appId,
        SETTINGS_KEYS.HERMES_WEBHOOK_HMAC_SECRET,
      );

      const body = JSON.stringify({
        event_type: payload.eventType,
        entity: payload.entity,
        entityId: payload.entityId ?? null,
        before: payload.before ?? null,
        after: payload.after ?? null,
        timestamp: new Date().toISOString(),
      });

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (secret) {
        const hmac = crypto
          .createHmac('sha256', secret)
          .update(body)
          .digest('hex');
        headers['X-Hub-Signature-256'] = `sha256=${hmac}`;
      }

      const res = await fetch(url, {
        method: 'POST',
        headers,
        body,
        redirect: 'error',
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) {
        this.logger.warn(
          `Agent webhook returned non-OK (${res.status}) for app ${appId}`,
        );
      }
    } catch (err) {
      this.logger.error(
        'Agent webhook push failed',
        err instanceof Error ? err.stack : String(err),
      );
    }
  }

  private isAllowedUrl(raw: string): boolean {
    try {
      const u = new URL(raw);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
      const allowed = (process.env.HERMES_WEBHOOK_ALLOWED_HOSTS ?? '')
        .split(',')
        .map((h) => h.trim().toLowerCase())
        .filter(Boolean);
      return allowed.includes(u.hostname.toLowerCase());
    } catch {
      return false;
    }
  }
}
