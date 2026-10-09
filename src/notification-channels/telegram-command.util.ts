// cotebek/src/notification-channels/telegram-command.util.ts
import { botMessages } from 'src/common/templates/message-templates';

export interface LinkedApp {
  appId: string;
  name: string;
}

export type ResolveResult =
  { ok: true; app: LinkedApp; value?: string } | { ok: false; message: string };

// Telegram messages are sent with parse_mode HTML, so user-facing names
// (e.g. "Kopi & Teh") must be escaped or the whole message fails to send.
// Still exported because the Telegram controller imports it until step T3b.

/* export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
} */

// Resolves which business a Telegram command targets.
// hasValue: the last token is the command's value (on/off, phone number, ...)
// and everything before it is the business selector. Without hasValue, all
// tokens form the selector.
export function resolveApp(
  command: string,
  args: string[],
  apps: LinkedApp[],
  options: { hasValue: boolean; exampleValue?: string },
): ResolveResult {
  if (apps.length === 0) {
    return { ok: false, message: botMessages.chatNotLinked() };
  }

  const names = apps.map((a) => a.name);
  const value = options.hasValue ? args[args.length - 1] : undefined;
  const selectorTokens = options.hasValue ? args.slice(0, -1) : args;
  const selector = selectorTokens.join(' ').trim();

  if (!selector) {
    if (apps.length === 1) return { ok: true, app: apps[0], value };
    return {
      ok: false,
      message: botMessages.selectorRequired(
        command,
        names,
        options.exampleValue,
      ),
    };
  }

  if (/^\d+$/.test(selector)) {
    const app = apps[Number(selector) - 1];
    if (!app) {
      return {
        ok: false,
        message: botMessages.selectorNumberNotFound(selector, names),
      };
    }
    return { ok: true, app, value };
  }

  const needle = selector.toLowerCase();
  const exact = apps.filter((a) => a.name.toLowerCase() === needle);
  const matches =
    exact.length > 0
      ? exact
      : apps.filter((a) => a.name.toLowerCase().includes(needle));

  if (matches.length === 1) return { ok: true, app: matches[0], value };

  if (matches.length === 0) {
    return {
      ok: false,
      message: botMessages.selectorNameNotFound(selector, names),
    };
  }

  return {
    ok: false,
    message: botMessages.selectorAmbiguous(
      selector,
      matches.map((a) => a.name),
    ),
  };
}
