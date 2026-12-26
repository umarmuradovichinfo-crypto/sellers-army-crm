jest.mock('../prisma/prisma.service', () => ({ PrismaService: class {} }));
jest.mock('../common/leader.service', () => ({ LeaderService: class {} }));
jest.mock('../generated/prisma/client', () => ({ Prisma: {} }));
import { SalesbotService, untilTashkent } from './salesbot.service';
import { ChatService } from './chat.service';
import { TelegramClient } from './telegram.client';

/** exec() uchun yengil soxta prisma: bitta run + yangilanishlar jurnali */
function mkSvc(chat: any) {
  const updates: any[] = [];
  const prisma: any = {
    salesbotRun: {
      findUnique: async () => ({ id: 'r1', leadId: 'L1', botId: 'B1', varsJson: '{}' }),
      update: async (a: any) => { updates.push(a.data); return {}; },
    },
  };
  const activity: any = { record: jest.fn() };
  const svc = new SalesbotService({} as any, prisma, {} as any, chat, activity, {} as any);
  const exec = (step: any) => (svc as any).exec('r1', 'L1', step, 'Bot');
  return { svc, exec, updates, activity };
}

describe('untilTashkent', () => {
  const T = (iso: string) => new Date(iso);
  it('N kun keyin soat HH:00 Toshkent (UTC+5)', () => {
    // 2026-12-27 10:00 UTC = 15:00 Toshkent; +1 kun 10:00 Toshkent = 2026-12-28 05:00 UTC
    expect(untilTashkent(T('2026-12-27T10:00:00Z'), 1, 10).toISOString()).toBe('2026-12-28T05:00:00.000Z');
  });
  it('kun chegarasi: UTC 20:30 = Toshkent ertasi 01:30 — «bugun» Toshkent bo\'yicha', () => {
    // Toshkent sanasi 2026-12-28; +1 kun => 2026-12-29 08:00 Toshkent = 03:00 UTC
    expect(untilTashkent(T('2026-12-27T20:30:00Z'), 1, 8).toISOString()).toBe('2026-12-29T03:00:00.000Z');
  });
  it('days=0: soat hali kelmagan bo\'lsa bugun, o\'tgan bo\'lsa ertaga', () => {
    // Toshkent 15:00 (10:00 UTC): 18:00 bugun = 13:00 UTC; 9:00 o'tgan -> ertaga 04:00 UTC
    expect(untilTashkent(T('2026-12-27T10:00:00Z'), 0, 18).toISOString()).toBe('2026-12-27T13:00:00.000Z');
    expect(untilTashkent(T('2026-12-27T10:00:00Z'), 0, 9).toISOString()).toBe('2026-12-28T04:00:00.000Z');
  });
  it('oy/yil almashishi', () => {
    expect(untilTashkent(T('2026-12-31T10:00:00Z'), 2, 0).toISOString()).toBe('2027-01-01T19:00:00.000Z');
  });
});

describe('Salesbot pause until', () => {
  it('until: resumeAt Toshkent vaqti bilan; min/hour/day eskicha', async () => {
    const { exec, updates } = mkSvc({});
    expect(await exec({ id: 'p', type: 'pause', unit: 'until', days: 1, hour: 10 })).toBe('pause');
    const at = new Date(updates[0].resumeAt);
    expect(at.getUTCMinutes()).toBe(0);
    expect(at.getUTCHours()).toBe(5); // 10:00 Toshkent = 05:00 UTC
    expect(at.getTime()).toBeGreaterThan(Date.now());
    expect(updates[0].state).toBe('paused');
    await exec({ id: 'p', type: 'pause', amount: 2, unit: 'hour' });
    const d = new Date(updates[1].resumeAt).getTime() - Date.now();
    expect(Math.abs(d - 2 * 3_600_000)).toBeLessThan(5000);
  });
});

describe('Salesbot message qadami', () => {
  const chat = () => ({ sendMessage: jest.fn().mockResolvedValue({}) });
  it('eski xabar (media/kind yo\'q): reply tugma javob kutadi, opts eskicha', async () => {
    const c = chat(); const { exec, updates } = mkSvc(c);
    expect(await exec({ id: 'm', type: 'message', text: 'Salom', buttons: [{ id: 'a', label: 'Ha' }] })).toBe('wait');
    expect(c.sendMessage).toHaveBeenCalledWith('L1', 'Salom', expect.anything(), expect.objectContaining({ buttons: ['Ha'], urlButtons: [], keyboard: [], media: null, html: false }));
    expect(updates.pop().state).toBe('waiting');
  });
  it('url va keyboard tugmalar javob KUTMAYDI', async () => {
    const c = chat(); const { exec } = mkSvc(c);
    const r = await exec({ id: 'm', type: 'message', text: '<b>Salom</b>', next: 'n2', buttons: [
      { id: 'a', label: 'Buyurtma', kind: 'url', url: 'https://x.uz/', webApp: true }, { id: 'b', label: 'Yozilish', kind: 'keyboard' }] });
    expect(r).toBe('n2');
    expect(c.sendMessage.mock.calls[0][3]).toMatchObject({ buttons: [], urlButtons: [{ text: 'Buyurtma', url: 'https://x.uz/', webApp: true }], keyboard: ['Yozilish'], html: true });
  });
  it('video: matn yuborilmaydi, media uzatiladi', async () => {
    const c = chat(); const { exec } = mkSvc(c);
    await exec({ id: 'm', type: 'message', text: 'bu yuborilmasin', media: { tur: 'video', fileId: 'FILEID1234567', nom: 'Salom video' } });
    expect(c.sendMessage.mock.calls[0][1]).toBe('');
    expect(c.sendMessage.mock.calls[0][3].media).toMatchObject({ tur: 'video', fileId: 'FILEID1234567' });
  });
  it('faqat url tugmali + media-siz bo\'sh matn: yuborilmaydi', async () => {
    const c = chat(); const { exec } = mkSvc(c);
    expect(await exec({ id: 'm', type: 'message', text: '  ', next: 'z' })).toBe('z');
    expect(c.sendMessage).not.toHaveBeenCalled();
  });
});

describe('ChatService.sendMessage → TelegramClient (Telegram API mock)', () => {
  const realFetch = global.fetch;
  let calls: { url: string; body: any }[];
  let tg: TelegramClient;
  let created: any[];
  let chat: ChatService;
  beforeEach(() => {
    process.env.TELEGRAM_BOT_TOKEN = 'TESTTOKEN';
    calls = [];
    (global as any).fetch = jest.fn(async (url: string, init: any) => {
      calls.push({ url, body: JSON.parse(init.body) });
      return { json: async () => ({ ok: true, result: { message_id: 7 } }) };
    });
    tg = new TelegramClient();
    created = [];
    chat = Object.create(ChatService.prototype);
    Object.assign(chat as any, {
      tg,
      prisma: {
        lead: { findUnique: async () => ({ id: 'L1', telegramChatId: '555' }) },
        message: { findFirst: async () => null, create: async (a: any) => { created.push(a.data); return a.data; } },
      },
      activity: { record: async () => undefined },
      shorten: async (t: string) => t,
      convFor: async () => 1,
    });
  });
  afterEach(() => { (global as any).fetch = realFetch; delete process.env.TELEGRAM_BOT_TOKEN; });

  it('video → sendVideoNote, matn/caption yo\'q; lentada «Yumaloq video»', async () => {
    await chat.sendMessage('L1', 'matn', undefined, { media: { tur: 'video', fileId: 'VID_FILE_ID_1', nom: 'Kirish' } });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toMatch(/\/sendVideoNote$/);
    expect(calls[0].body).toMatchObject({ chat_id: '555', video_note: 'VID_FILE_ID_1' });
    expect(calls[0].body.text).toBeUndefined();
    expect(calls[0].body.caption).toBeUndefined();
    expect(created[0].text).toBe('🎥 Yumaloq video: Kirish');
  });
  it('audio → sendVoice + caption (≤1024, HTML); lentada «Audio»', async () => {
    await chat.sendMessage('L1', '<b>Eshiting</b> ' + 'x'.repeat(2000), undefined, { html: true, media: { tur: 'audio', fileId: 'AUD_FILE_ID_1', nom: 'Ovoz' } });
    expect(calls[0].url).toMatch(/\/sendVoice$/);
    expect(calls[0].body.voice).toBe('AUD_FILE_ID_1');
    expect(calls[0].body.caption.length).toBeLessThanOrEqual(1024);
    expect(calls[0].body.parse_mode).toBe('HTML');
    expect(created[0].text.startsWith('🎤 Audio: Ovoz\nEshiting')).toBe(true);
  });
  it('photo qisqa caption → bitta sendPhoto + caption + tugma', async () => {
    await chat.sendMessage('L1', '<b>Salom</b> rasm', undefined, { html: true, buttons: ['Ha'], media: { tur: 'photo', fileId: 'PHOTO_FILE_ID_1', nom: 'Muqova' } });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toMatch(/\/sendPhoto$/);
    expect(calls[0].body.photo).toBe('PHOTO_FILE_ID_1');
    expect(calls[0].body.caption).toBe('<b>Salom</b> rasm');
    expect(calls[0].body.reply_markup.inline_keyboard).toEqual([[{ text: 'Ha', callback_data: 'sb:0' }]]);
    expect(created[0].text.startsWith('🖼 Rasm: Muqova\nSalom rasm')).toBe(true);
  });
  it('photo uzun matn → sendPhoto (captionsiz, tugmasiz) + sendMessage to\'liq matn + tugma', async () => {
    const long = 'x'.repeat(2000);
    await chat.sendMessage('L1', long, undefined, { buttons: ['Ha'], media: { tur: 'photo', fileId: 'PHOTO_FILE_ID_1', nom: 'Muqova' } });
    expect(calls).toHaveLength(2);
    expect(calls[0].url).toMatch(/\/sendPhoto$/);
    expect(calls[0].body.caption).toBeUndefined();
    expect(calls[0].body.reply_markup).toBeUndefined();
    expect(calls[1].url).toMatch(/\/sendMessage$/);
    expect(calls[1].body.text).toBe(long);
    expect(calls[1].body.reply_markup.inline_keyboard).toEqual([[{ text: 'Ha', callback_data: 'sb:0' }]]);
  });
  it('url tugma → inline url; webApp → web_app; reply → callback sb:i', async () => {
    await chat.sendMessage('L1', 'Salom', undefined, { buttons: ['Ha'], urlButtons: [{ text: 'Sayt', url: 'https://a.uz/' }, { text: 'App', url: 'https://b.uz/', webApp: true }] });
    expect(calls[0].body.reply_markup.inline_keyboard).toEqual([
      [{ text: 'Ha', callback_data: 'sb:0' }], [{ text: 'Sayt', url: 'https://a.uz/' }], [{ text: 'App', web_app: { url: 'https://b.uz/' } }],
    ]);
  });
  it('keyboard → pastki klaviatura', async () => {
    await chat.sendMessage('L1', 'Salom', undefined, { keyboard: ['Yozilish'] });
    expect(calls[0].body.reply_markup).toEqual({ keyboard: [[{ text: 'Yozilish' }]], resize_keyboard: true, is_persistent: true });
  });
  it('eski chaqiruv (opts yo\'q): parse_mode yo\'q, reply_markup yo\'q', async () => {
    await chat.sendMessage('L1', 'a < b & c');
    expect(calls[0].body.parse_mode).toBeUndefined();
    expect(calls[0].body.reply_markup).toBeUndefined();
    expect(calls[0].body.text).toBe('a < b & c');
  });
  it('HTML parse xatosi → teglarsiz qayta yuboriladi', async () => {
    let n = 0;
    (global as any).fetch = jest.fn(async (url: string, init: any) => {
      calls.push({ url, body: JSON.parse(init.body) });
      return { json: async () => (n++ === 0 ? { ok: false, description: "Bad Request: can't parse entities" } : { ok: true, result: { message_id: 9 } }) };
    });
    await chat.sendMessage('L1', '<b>Salom</b>', undefined, { html: true });
    expect(calls).toHaveLength(2);
    expect(calls[0].body.parse_mode).toBe('HTML');
    expect(calls[1].body.parse_mode).toBeUndefined();
    expect(calls[1].body.text).toBe('Salom');
  });
});
