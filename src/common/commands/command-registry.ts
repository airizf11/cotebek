// cotebek/src/common/commands/command-registry.ts
import { APP_ROLES } from 'src/common/constants/enums.constant';

export type Channel = 'whatsapp' | 'telegram';

export interface CommandDef {
  key: string;
  names: string[]; // what the user may type, without slash
  shownAs?: Partial<Record<Channel, string>>; // name shown in help per channel
  description: string;
  argsHint?: string;
  acceptsArgs?: RegExp; // arguments that make this a command; anything else goes to the assistant
  roles: string[];
  channels: Channel[];
  /** Telegram only: restricted to the chat's owner/admin (telegram_admin_user_id) */
  ownerOnly?: boolean;
  /** true = executed by CommandService; false = the channel adapter handles it itself */
  shared: boolean;
}

const OWNER_UP: string[] = [APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN];
const ALL: string[] = [...OWNER_UP, APP_ROLES.STAFF];
const OWNER_ONLY = { ownerOnly: true, roles: OWNER_UP };

const tgCommand = (
  key: string,
  description: string,
  extra: Partial<CommandDef> = {},
): CommandDef => ({
  key,
  names: [key],
  description,
  roles: ALL,
  channels: ['telegram'],
  shared: false,
  ...extra,
});

export const COMMANDS: CommandDef[] = [
  tgCommand('usaha', 'Daftar usaha yang terhubung ke chat ini'),
  {
    key: 'daily',
    names: ['harian', 'daily', 'laporan'],
    shownAs: { whatsapp: 'harian', telegram: 'laporan' },
    description: 'Laporan harian sekarang (default hari ini)',
    argsHint: '[kemarin]',
    acceptsArgs: /^(kemarin|yesterday|hari ini|today)?$/i,
    roles: OWNER_UP,
    channels: ['whatsapp', 'telegram'],
    shared: true,
  },
  tgCommand('ping', 'Cek status bot'),
  {
    key: 'reset',
    names: ['reset'],
    description: 'Mulai percakapan dari awal',
    acceptsArgs: /^$/,
    roles: ALL,
    channels: ['whatsapp'],
    shared: true,
  },
  {
    key: 'help',
    names: ['bantuan', 'help'],
    description: 'Tampilkan daftar perintah',
    acceptsArgs: /^$/,
    roles: ALL,
    channels: ['whatsapp'],
    shared: true,
  },
  tgCommand('waconnect', 'Hubungkan WhatsApp (kirim QR)', OWNER_ONLY),
  tgCommand('wadisconnect', 'Putuskan WhatsApp', OWNER_ONLY),
  tgCommand('waauto', 'Update order otomatis via WhatsApp', {
    ...OWNER_ONLY,
    argsHint: 'on|off',
  }),
  tgCommand('wareportto', 'Nomor WA penerima laporan harian', {
    ...OWNER_ONLY,
    argsHint: '628xxxxxxxxxx',
  }),
  tgCommand('watest', 'Kirim pesan tes WhatsApp', OWNER_ONLY),
  tgCommand('unlink', 'Putuskan chat ini dari usaha', OWNER_ONLY),
];

const shown = (c: CommandDef, channel: Channel): string =>
  c.shownAs?.[channel] ?? c.names[0];

const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** commands executed by CommandService for this channel */
export function parseCommand(
  text: string,
  channel: Channel,
): { def: CommandDef; args: string } | null {
  const [first = '', ...rest] = text.trim().replace(/^\//, '').split(/\s+/);
  const args = rest.join(' ').trim();
  const def = COMMANDS.find(
    (c) =>
      c.shared &&
      c.channels.includes(channel) &&
      c.names.includes(first.toLowerCase()),
  );
  if (!def) return null;
  if (def.acceptsArgs && !def.acceptsArgs.test(args)) return null;
  return { def, args };
}

export function helpText(role: string, prefix: string): string {
  const p = prefix === '*' ? '' : `${prefix} `;
  return COMMANDS.filter(
    (c) => c.channels.includes('whatsapp') && c.roles.includes(role),
  )
    .map(
      (c) =>
        `${p}${shown(c, 'whatsapp')}${c.argsHint ? ` ${c.argsHint}` : ''} - ${c.description}`,
    )
    .join('\n');
}

/** HTML lines for the Telegram /help, split by who may use them */
export function helpTelegramSections(): {
  everyone: string;
  ownerOnly: string;
} {
  const line = (c: CommandDef): string => {
    const name = `/${shown(c, 'telegram')}`;
    return c.argsHint
      ? `• <code>${name} ${esc(c.argsHint)}</code> - ${esc(c.description)}`
      : `• ${name} - ${esc(c.description)}`;
  };
  const list = COMMANDS.filter((c) => c.channels.includes('telegram'));
  return {
    everyone: list
      .filter((c) => !c.ownerOnly)
      .map(line)
      .join('\n'),
    ownerOnly: list
      .filter((c) => c.ownerOnly)
      .map(line)
      .join('\n'),
  };
}
