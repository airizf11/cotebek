// cotebek/src/common/templates/message-templates.ts
export function orderStatusWhatsapp(p: {
  customerName: string | null;
  orderNumber: string;
  status: string;
  businessName: string;
}): string {
  const hello = p.customerName ? `Halo ${p.customerName}` : 'Halo';
  const lines: Record<string, string> = {
    RECEIVED: `pesanan ${p.orderNumber} sudah kami terima. Terima kasih!`,
    IN_PROCESS: `pesanan ${p.orderNumber} sedang kami proses.`,
    READY: `pesanan ${p.orderNumber} sudah siap diambil. Silakan datang ya!`,
    DONE: `pesanan ${p.orderNumber} sudah selesai. Terima kasih sudah memakai jasa kami!`,
    CANCELLED: `pesanan ${p.orderNumber} dibatalkan. Hubungi kami jika ada pertanyaan.`,
  };
  return `${hello}, ${lines[p.status] ?? `status pesanan ${p.orderNumber}: ${p.status}.`}\n– ${p.businessName}`;
}

export function orderReadyPush(p: { orderNumber: string }): {
  title: string;
  body: string;
} {
  return {
    title: 'Pesanan Siap Diambil! 🎉',
    body: `Order ${p.orderNumber} sudah siap, silakan diambil.`,
  };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function rupiah(amount: number): string {
  return `Rp${amount.toLocaleString('id-ID')}`;
}

function signedRupiah(amount: number): string {
  return amount < 0 ? `-${rupiah(-amount)}` : rupiah(amount);
}

function paymentRows(
  d: DailyReportData,
  max = 5,
): Array<{ label: string; amount: number }> {
  const sorted = [...(d.paymentMethods ?? [])]
    .filter((m) => m.amount > 0)
    .sort((a, b) => b.amount - a.amount);
  const shown = sorted
    .slice(0, max)
    .map((m) => ({ label: m.method || 'Tanpa metode', amount: m.amount }));
  const rest = sorted.slice(max).reduce((s, m) => s + m.amount, 0);
  if (rest > 0) shown.push({ label: 'Lainnya', amount: rest });
  return shown;
}

function methodBlock(d: DailyReportData, title: string): string {
  const rows = paymentRows(d);
  if (rows.length === 0) return '';
  return (
    `\n\n${title}:\n` +
    rows
      .map((m) => `- ${m.label.replace(/\*/g, '')}: ${rupiah(m.amount)}`)
      .join('\n')
  );
}

const ORDER_STATUS_LABEL: Record<string, string> = {
  RECEIVED: 'Diterima',
  IN_PROCESS: 'Diproses',
  READY: 'Siap diambil',
};

export interface DailyReportData {
  kind: 'BUSINESS' | 'PERSONAL';
  dateStr: string;
  businessName: string;
  revenue: number;
  netProfit: number;
  totalOrders: number;
  lastWeekRevenue: number;
  yesterdayOrders: Array<{
    orderNumber: string;
    customerName: string;
    finalAmount: number;
    paymentStatus: string;
  }>;
  inProcessOrders: Array<{
    orderNumber: string;
    customerName: string;
    status: string;
  }>;
  unpaidOrders: Array<{
    orderNumber: string;
    customerName: string;
    finalAmount: number;
  }>;
  cashFlow: {
    totalIn: number;
    totalOut: number;
    topExpenses: Array<{ description: string; amount: number }>;
  };
  topItems: Array<{ itemName: string; totalSold: number }>;
  paymentMethods?: Array<{ method: string; amount: number }>;
}

export function dailyReportTelegram(d: DailyReportData): string {
  const MAX_ROWS = 8;
  const list = <T>(items: T[], render: (item: T) => string): string => {
    const shown = items.slice(0, MAX_ROWS).map(render).join('\n');
    const rest = items.length - MAX_ROWS;
    return rest > 0 ? `${shown}\n+${rest} lainnya` : shown;
  };

  let growthLine = '';
  if (d.lastWeekRevenue > 0) {
    const pct = Math.round(
      ((d.revenue - d.lastWeekRevenue) / d.lastWeekRevenue) * 100,
    );
    growthLine = ` (${pct >= 0 ? '▲' : '▼'}${Math.abs(pct)}% dari minggu lalu)`;
  }

  const unpaidTotal = d.unpaidOrders.reduce((s, o) => s + o.finalAmount, 0);
  const isPersonal = d.kind === 'PERSONAL';

  const sections = [
    // V1
    /* `🏪 <b>${escapeHtml(d.businessName)}</b>\n📊 <b>Laporan Harian</b>\n${d.dateStr}`,
    `<b>Ringkasan</b>\nOmzet ${rupiah(d.revenue)}${growthLine}\nLaba bersih ${rupiah(d.netProfit)}\nOrder ${d.totalOrders} · belum lunas ${d.unpaidOrders.length}`, */

    // V2
    `${isPersonal ? '💰' : '🏪'} <b>${escapeHtml(d.businessName)}</b>\n📊 <b>${isPersonal ? 'Catatan Keuangan Harian' : 'Laporan Harian'}</b>\n${d.dateStr}`,
    isPersonal
      ? `<b>Ringkasan</b>\nPemasukan ${rupiah(d.cashFlow.totalIn)}\nPengeluaran ${rupiah(d.cashFlow.totalOut)}\nSelisih ${signedRupiah(d.cashFlow.totalIn - d.cashFlow.totalOut)}`
      : `<b>Ringkasan</b>\nOmzet ${rupiah(d.revenue)}${growthLine}\nLaba bersih ${rupiah(d.netProfit)}\nOrder ${d.totalOrders} · belum lunas ${d.unpaidOrders.length}`,
  ];

  if (d.yesterdayOrders.length > 0) {
    sections.push(
      `<b>Order kemarin (${d.yesterdayOrders.length})</b>\n` +
        list(
          d.yesterdayOrders,
          (o) =>
            `• ${o.orderNumber} · ${escapeHtml(o.customerName)} · ${rupiah(o.finalAmount)} · ${o.paymentStatus === 'PAID' ? 'Lunas' : 'Belum lunas'}`,
        ),
    );
  }

  if (d.inProcessOrders.length > 0) {
    sections.push(
      `<b>Sedang diproses (${d.inProcessOrders.length})</b>\n` +
        list(
          d.inProcessOrders,
          (o) =>
            `• ${o.orderNumber} · ${escapeHtml(o.customerName)} · ${ORDER_STATUS_LABEL[o.status] ?? o.status}`,
        ),
    );
  }

  if (isPersonal) {
    if (d.cashFlow.topExpenses.length > 0) {
      sections.push(
        `<b>Pengeluaran terbesar</b>\n` +
          list(
            d.cashFlow.topExpenses,
            (e) => `• ${escapeHtml(e.description)} · ${rupiah(e.amount)}`,
          ),
      );
    }
  } else {
    sections.push(
      `<b>Kas kemarin</b>\nMasuk ${rupiah(d.cashFlow.totalIn)} · Keluar ${rupiah(d.cashFlow.totalOut)}` +
        (d.cashFlow.topExpenses.length > 0
          ? `\nKeluar terbesar: ${d.cashFlow.topExpenses.map((e) => `${escapeHtml(e.description)} ${rupiah(e.amount)}`).join(', ')}`
          : ''),
    );
  }

  const methods = paymentRows(d);
  if (methods.length > 0) {
    sections.push(
      `<b>${isPersonal ? 'Pemasukan' : 'Kas masuk'} per metode</b>\n` +
        methods
          .map((m) => `• ${escapeHtml(m.label)} · ${rupiah(m.amount)}`)
          .join('\n'),
    );
  }

  if (d.unpaidOrders.length > 0) {
    sections.push(
      `<b>Belum lunas (${d.unpaidOrders.length} order · ${rupiah(unpaidTotal)})</b>\n` +
        list(
          d.unpaidOrders,
          (o) =>
            `• ${o.orderNumber} · ${escapeHtml(o.customerName)} · ${rupiah(o.finalAmount)}`,
        ),
    );
  }

  if (d.topItems.length > 0) {
    sections.push(
      `<b>Terlaris</b>\n${d.topItems
        .slice(0, 3)
        .map((i) => `${escapeHtml(i.itemName)} (${i.totalSold})`)
        .join(', ')}`,
    );
  }

  return sections.join('\n\n');
}

export function dailyReportWhatsapp(d: DailyReportData): string {
  if (d.kind === 'PERSONAL') {
    const top = d.cashFlow.topExpenses
      .slice(0, 3)
      .map((e) => `- ${e.description} ${rupiah(e.amount)}`)
      .join('\n');
    return (
      `💰 *${d.businessName.replace(/\*/g, '')}*\n` +
      `📊 *Catatan Keuangan Harian*\n${d.dateStr}\n\n` +
      `Pemasukan: ${rupiah(d.cashFlow.totalIn)}\n` +
      `Pengeluaran: ${rupiah(d.cashFlow.totalOut)}\n` +
      `Selisih: ${signedRupiah(d.cashFlow.totalIn - d.cashFlow.totalOut)}` +
      methodBlock(d, 'Pemasukan per metode') +
      (top ? `\n\nPengeluaran terbesar:\n${top}` : '')
    );
  }

  const unpaidTotal = d.unpaidOrders.reduce((s, o) => s + o.finalAmount, 0);
  return (
    `🏪 *${d.businessName.replace(/\*/g, '')}*\n` +
    `📊 *Laporan Harian*\n${d.dateStr}\n\n` +
    `Omzet: ${rupiah(d.revenue)}\n` +
    `Laba bersih: ${rupiah(d.netProfit)}\n` +
    `Order: ${d.totalOrders} · belum lunas: ${d.unpaidOrders.length} (${rupiah(unpaidTotal)})\n\n` +
    `Kas masuk: ${rupiah(d.cashFlow.totalIn)}\n` +
    // `Kas keluar: ${rupiah(d.cashFlow.totalOut)}`
    `Kas keluar: ${rupiah(d.cashFlow.totalOut)}` +
    methodBlock(d, 'Kas masuk per metode bayar')
  );
}

function numbered(names: string[]): string {
  return names.map((n, i) => `${i + 1}. ${escapeHtml(n)}`).join('\n');
}

// All Telegram bot replies. Telegram messages use parse_mode HTML, so every
// dynamic value is escaped here; callers pass raw names.
export const botMessages = {
  chatNotLinked: (): string => 'Chat ini belum terhubung ke usaha manapun.',

  businessList: (names: string[]): string =>
    `Usaha di chat ini:\n${numbered(names)}`,

  notAuthorized: (business: string): string =>
    `Perintah ini hanya untuk pemilik/admin ${escapeHtml(business)}. Jika kamu pemiliknya, hubungkan ulang chat ini dengan kode baru dari web admin.`,

  selectorRequired: (
    command: string,
    names: string[],
    exampleValue?: string,
  ): string => {
    const example = exampleValue ? ` ${exampleValue}` : '';
    return (
      `Chat ini terhubung ke ${names.length} usaha. Tambahkan nomor atau nama usaha:\n` +
      `${command} 1${example}\n` +
      `${command} ${escapeHtml(names[0].toLowerCase())}${example}\n\n` +
      numbered(names)
    );
  },

  selectorNumberNotFound: (selector: string, names: string[]): string =>
    `Nomor ${selector} tidak ada.\n\n${numbered(names)}`,

  selectorNameNotFound: (selector: string, names: string[]): string =>
    `Usaha "${escapeHtml(selector)}" tidak ditemukan.\n\n${numbered(names)}`,

  selectorAmbiguous: (selector: string, matches: string[]): string =>
    `Nama "${escapeHtml(selector)}" cocok ke lebih dari satu usaha, tulis lebih lengkap:\n` +
    matches.map((n) => `- ${escapeHtml(n)}`).join('\n'),

  unlinked: (business: string): string =>
    `${escapeHtml(business)}: chat ini sudah diputus. Hubungkan lagi dengan kode baru dari web admin kalau perlu.`,

  waAutoFormat: (): string => 'Format: /waauto on atau /waauto off',

  waNotConnected: (business: string): string =>
    `${escapeHtml(business)}: WhatsApp belum terhubung. Jalankan /waconnect dulu.`,

  waAutoOn: (business: string): string =>
    `${escapeHtml(business)}: update order otomatis via WhatsApp AKTIF. Customer dapat pesan saat status Siap diambil dan Selesai.`,

  waAutoOff: (business: string): string =>
    `${escapeHtml(business)}: update order otomatis via WhatsApp dimatikan.`,

  waReportToFormat: (): string =>
    'Format: /wareportto 628xxxxxxxxxx (angka saja, tanpa + atau spasi)',

  waReportToSet: (business: string, number: string): string =>
    `${escapeHtml(business)}: laporan harian WhatsApp akan dikirim ke ${number} mulai besok.`,

  waAlreadyConnected: (business: string): string =>
    `${escapeHtml(business)}: WhatsApp sudah tersambung.`,

  waInstanceNoQr: (business: string, instanceName: string): string =>
    `${escapeHtml(business)}: instance ${instanceName} dibuat, tapi QR code tidak tersedia. Cek EvolMan, atau hubungi Admin.`,

  // Plain text on purpose: photo captions are sent without HTML parsing.
  waQrCaption: (business: string): string =>
    `${business}: scan QR ini pakai WhatsApp (Linked Devices) dalam 60 detik.`,

  waConnectFailed: (reason: string): string =>
    `Gagal connect WhatsApp: ${escapeHtml(reason)}`,

  waDisconnected: (business: string): string =>
    `${escapeHtml(business)}: WhatsApp diputus dan update order otomatis dimatikan. Jalankan /waconnect untuk menghubungkan lagi.`,

  waNothingToDisconnect: (business: string): string =>
    `${escapeHtml(business)}: WhatsApp belum terhubung.`,

  waDisconnectFailed: (reason: string): string =>
    `Gagal memutus WhatsApp: ${escapeHtml(reason)}`,

  waTestNoReportNumber: (business: string): string =>
    `${escapeHtml(business)}: nomor laporan belum diatur. Gunakan /wareportto dulu.`,

  waTestSent: (business: string, number: string): string =>
    `${escapeHtml(business)}: pesan tes dikirim ke ${number}.`,

  waTestFailed: (business: string, reason: string): string =>
    `${escapeHtml(business)}: gagal mengirim pesan tes. ${escapeHtml(reason)}`,

  waTestMessage: (): string => 'Tes WhatsApp dari CoTE System berhasil ✅',

  ping: (): string =>
    'Ping? 🏓 Pong! CoTE System Bot aktif, siap melakukan apa saja yang telah ditugaskan.',

  linkSuccess: (): string =>
    'SUKSES! ✅ Berhasil Terhubung! Grup / Chat Room ini sekarang akan terima Update dari CoTE System, berdasarkan yang telah ditugaskan.',

  linkFailed: (): string =>
    'MAAF! ❌ Kode salah, tidak valid, atau sudah kedaluwarsa. Silahkan coba lagi.',

  // V1
  /* help: (): string =>
    '👋 <b>Halo! Saya Bot CoTE System.</b>\n\n' +
    'Saya bisa bantu kirim laporan harian &amp; notifikasi usaha.\n\n' +
    '📌 <b>Untuk semua anggota chat:</b>\n' +
    '• /usaha - Daftar usaha yang terhubung ke chat ini\n' +
    '• /laporan - Laporan hari ini\n' +
    '• /ping - Cek status bot\n\n' +
    '🔐 <b>Khusus pemilik/admin:</b>\n' +
    '• /waconnect - Hubungkan WhatsApp (kirim QR)\n' +
    '• /wadisconnect - Putuskan WhatsApp\n' +
    '• <code>/waauto on</code> atau <code>off</code> - Update order otomatis via WhatsApp\n' +
    '• <code>/wareportto 628xxxxxxxxxx</code> - Nomor WA penerima laporan harian\n' +
    '• /watest - Kirim pesan tes WhatsApp\n' +
    '• /unlink - Putuskan chat ini dari usaha\n\n' +
    'Kalau chat ini terhubung ke lebih dari satu usaha, tambahkan nomor atau nama usaha, contoh: <code>/waauto 2 on</code>.\n' +
    'Kirim 8 karakter kode dari web admin untuk menghubungkan usaha.', */

  // V2
  help: (everyone: string, ownerOnly: string): string =>
    '👋 <b>Halo! Saya Bot CoTE System.</b>\n\n' +
    'Saya bisa bantu kirim laporan harian &amp; notifikasi usaha.\n\n' +
    '📌 <b>Untuk semua anggota chat:</b>\n' +
    `${everyone}\n\n` +
    '🔐 <b>Khusus pemilik/admin:</b>\n' +
    `${ownerOnly}\n\n` +
    'Kalau chat ini terhubung ke lebih dari satu usaha, tambahkan nomor atau nama usaha, contoh: <code>/waauto 2 on</code>.\n' +
    'Kirim 8 karakter kode dari web admin untuk menghubungkan usaha.',

  greeting: (): string =>
    'Halo! Ada yang bisa dibantu? Ketik /help untuk melihat perintah yang tersedia. 😊',
};

export const agentMessages = {
  resetDone: (): string => 'Siap, percakapan dimulai dari awal.',

  llmTimeout: (): string =>
    'Jawabannya butuh waktu lebih lama dari biasanya. Coba tanya lagi dengan lebih spesifik ya.',

  llmError: (): string =>
    'Maaf, saat ini saya belum bisa menjawab. Coba lagi sebentar lagi ya.',

  inputTooLong: (): string =>
    'Pesannya terlalu panjang. Coba dipersingkat dulu ya.',

  dailyLimit: (): string =>
    'Batas pertanyaan hari ini sudah tercapai. Coba lagi besok ya.',

  tooFast: (): string => 'Pertanyaannya terlalu cepat, tunggu sebentar ya.',

  queueFull: (): string =>
    'Masih ada beberapa pertanyaan yang sedang diproses. Kirim lagi sebentar lagi ya.',

  thanksReply: (): string => 'Sama-sama 🙏',

  commandNotAllowed: (): string =>
    'Perintah ini hanya untuk pemilik atau admin.',

  dailyNothing: (): string =>
    'Belum ada aktivitas untuk dilaporkan pada tanggal itu.',

  briefingHint: (prefix: string, kind: 'BUSINESS' | 'PERSONAL'): string => {
    const topic =
      kind === 'PERSONAL' ? 'pengeluaran minggu ini' : 'omzet minggu ini';
    return prefix === '*'
      ? `Ingin tahu lebih lanjut? Balas pesan ini dengan pertanyaannya, misalnya: ${topic}?`
      : `Ingin tahu lebih lanjut? Tulis ${prefix} lalu pertanyaannya, misalnya: ${prefix} ${topic}?`;
  },
};

export const opsMessages = {
  waDown: (business: string, instance: string): string =>
    `⚠️ <b>WhatsApp tidak tersambung</b>\n${escapeHtml(business)} (${escapeHtml(instance)})\nLaporan WhatsApp dicoba lagi tiap 10 menit sampai 3 jam.`,

  waRecovered: (business: string): string =>
    `✅ WhatsApp ${escapeHtml(business)} tersambung lagi, laporan terkirim.`,

  waGaveUp: (business: string): string =>
    `❌ Laporan WhatsApp ${escapeHtml(business)} tidak terkirim setelah 3 jam. Cek koneksi WhatsApp.`,
};
