import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { createHash, timingSafeEqual } from 'crypto';
import { appendFileSync } from 'fs';

/**
 * Telegram Bot API mijozi. Kalitsiz qurilgan — TELEGRAM_BOT_TOKEN env bo'lmasa
 * o'chiq turadi (enabled()=false). Kalit qo'yilgach 2 tomonlama yozishuv ishlaydi.
 *
 * Webhook: Sozlamalardagi «Webhook o'rnatish» tugmasi (manzil https://<backend>/api/v1/telegram/webhook).
 * Maxfiy kalit bilan o'rnatiladi; qo'lda kalitsiz o'rnatilgan webhook keyingi ishga tushishda avtomatik yangilanadi.
 */
export type TgExtra = { html?: boolean; urlButtons?: { text: string; url: string; webApp?: boolean }[]; keyboard?: string[] };
/** Telegram HTML'dan <b>/<i> (va boshqa) teglarni olib tashlash */
export const stripTags = (s: string) => String(s || '').replace(/<\/?[a-z][^>]*>/gi, '');

@Injectable()
export class TelegramClient implements OnApplicationBootstrap {
  private readonly logger = new Logger(TelegramClient.name);
  private readonly token = (process.env.TELEGRAM_BOT_TOKEN || '').trim();

  enabled(): boolean {
    return !!this.token;
  }

  /**
   * Webhook maxfiy kaliti (X-Telegram-Bot-Api-Secret-Token): TELEGRAM_WEBHOOK_SECRET yoki bot tokenidan hosil qilinadi —
   * shunda env qo'yilmagan bo'lsa ham begona so'rov soxta mijoz xabarini CRM'ga kirita olmaydi.
   */
  webhookSecret(): string {
    const env = (process.env.TELEGRAM_WEBHOOK_SECRET || '').trim();
    if (env) return env;
    return this.token ? createHash('sha256').update(`crm-tg-webhook:${this.token}`).digest('hex').slice(0, 48) : '';
  }

  checkSecret(got?: string): boolean {
    const a = Buffer.from(this.webhookSecret());
    const b = Buffer.from(String(got || ''));
    return a.length > 0 && a.length === b.length && timingSafeEqual(a, b);
  }

  // Ishga tushganda: avval kalitsiz o'rnatilgan webhook bo'lsa — shu manzilni kalit bilan qayta ro'yxatdan o'tkazamiz
  async onApplicationBootstrap() {
    if (!this.enabled() || process.env.NODE_ENV === 'test' || process.env.TELEGRAM_EXTERNAL_POLLER === '1') return;
    try {
      const info: any = await fetch(`${this.base()}/getWebhookInfo`).then((r) => r.json()).catch(() => null);
      const url = info?.result?.url;
      if (url && /\/telegram\/webhook$/.test(url)) {
        const r = await this.setWebhook(url);
        if (!r.ok) this.logger.warn(`Telegram webhook kalitini yangilab bo'lmadi: ${r.error}`);
      }
    } catch { /* tarmoq — keyingi ishga tushishda */ }
  }

  /**
   * FAQAT TEST: TELEGRAM_TEST_SINK=<fayl> berilgan va NODE_ENV !== 'production' bo'lsa, yuborilayotgan har bir xabar shu faylga
   * (JSON qatorlar, 0600) qo'shib yoziladi — e2e testlar botga ketgan matnni (masalan parol tiklash kodini) shu yerdan o'qiydi.
   * Production'da hech qachon ishlamaydi; yuborishning o'zi o'zgarmaydi (keyin odatdagidek API'ga so'rov ketadi).
   */
  private static testSink(chatId: string, text: string, meta: Record<string, unknown> = {}) {
    const file = (process.env.TELEGRAM_TEST_SINK || '').trim();
    if (!file || process.env.NODE_ENV === 'production') return;
    try { appendFileSync(file, JSON.stringify({ chatId: String(chatId), text, ...meta, at: Date.now() }) + '\n', { mode: 0o600 }); } catch { /* test yordamchisi */ }
  }

  private base() {
    // TELEGRAM_API_BASE — faqat test/mock uchun (standart: rasmiy Bot API)
    return `${(process.env.TELEGRAM_API_BASE || 'https://api.telegram.org').replace(/\/$/, '')}/bot${this.token}`;
  }

  /**
   * buttons — amoCRM Salesbot «reply» tugmalari: xabar ostidagi inline tugmalar (bosilganda callback_query keladi).
   * extra — html (parse_mode HTML), urlButtons (inline URL / Mini App, javob kutmaydi), keyboard (pastki klaviatura, javob kutmaydi).
   * Telegram bitta xabarga bitta reply_markup beradi: inline tugma bo'lsa pastki klaviatura qo'shilmaydi.
   */
  async sendMessage(chatId: string, text: string, buttons?: string[], extra: TgExtra = {}): Promise<{ ok: boolean; messageId?: string; error?: string }> {
    if (!this.enabled()) return { ok: false, error: 'TELEGRAM_DISABLED' };
    TelegramClient.testSink(chatId, text, { method: 'sendMessage' });
    const markup = TelegramClient.markup(buttons, extra);
    return this.post('sendMessage', { chat_id: chatId, link_preview_options: { is_disabled: true }, ...markup }, { text }, extra.html);
  }

  /** Yumaloq video (video_note): matn/caption yo'q; tugmalar bo'lsa reply_markup bilan. */
  async sendVideoNote(chatId: string, fileId: string, buttons?: string[], extra: TgExtra = {}): Promise<{ ok: boolean; messageId?: string; error?: string }> {
    if (!this.enabled()) return { ok: false, error: 'TELEGRAM_DISABLED' };
    TelegramClient.testSink(chatId, '', { method: 'sendVideoNote', fileId });
    return this.post('sendVideoNote', { chat_id: chatId, video_note: fileId, ...TelegramClient.markup(buttons, extra) }, {}, false);
  }

  /** Ovozli xabar (voice) + caption (≤1024). */
  async sendVoice(chatId: string, fileId: string, caption: string, buttons?: string[], extra: TgExtra = {}): Promise<{ ok: boolean; messageId?: string; error?: string }> {
    if (!this.enabled()) return { ok: false, error: 'TELEGRAM_DISABLED' };
    const cap = String(caption || '').slice(0, 1024);
    TelegramClient.testSink(chatId, cap, { method: 'sendVoice', fileId });
    return this.post('sendVoice', { chat_id: chatId, voice: fileId, ...TelegramClient.markup(buttons, extra) }, cap ? { caption: cap } : {}, extra.html);
  }

  async sendPhoto(chatId: string, fileId: string, caption: string, buttons?: string[], extra: TgExtra = {}): Promise<{ ok: boolean; messageId?: string; error?: string }> {
    if (!this.enabled()) return { ok: false, error: 'TELEGRAM_DISABLED' };
    const cap = String(caption || '').slice(0, 1024);
    TelegramClient.testSink(chatId, cap, { method: 'sendPhoto', fileId });
    return this.post('sendPhoto', { chat_id: chatId, photo: fileId, ...TelegramClient.markup(buttons, extra) }, cap ? { caption: cap } : {}, extra.html);
  }

  /** reply_markup: reply → inline callback (sb:i), url → inline url / web_app, keyboard → pastki klaviatura (inline bo'lmasa). */
  private static markup(buttons?: string[], extra: TgExtra = {}): Record<string, unknown> {
    const inline: unknown[][] = (buttons || []).map((b, i) => [{ text: b.slice(0, 64), callback_data: `sb:${i}` }]);
    for (const u of extra.urlButtons || []) inline.push([u.webApp ? { text: u.text.slice(0, 64), web_app: { url: u.url } } : { text: u.text.slice(0, 64), url: u.url }]);
    if (inline.length) return { reply_markup: { inline_keyboard: inline } };
    if (extra.keyboard?.length) return { reply_markup: { keyboard: extra.keyboard.map((k) => [{ text: k.slice(0, 64) }]), resize_keyboard: true, is_persistent: true } };
    return {};
  }

  /** textField: {text} yoki {caption}. html bo'lsa parse_mode HTML; Telegram parse xatosi bersa — teglarsiz qayta yuboriladi. */
  private async post(method: string, base: Record<string, unknown>, textField: { text?: string; caption?: string }, html?: boolean) {
    try {
      const send = async (tf: { text?: string; caption?: string }, parse: boolean) => {
        const res = await fetch(`${this.base()}/${method}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...base, ...tf, ...(parse ? { parse_mode: 'HTML' } : {}) }),
        });
        return (await res.json().catch(() => null)) as any;
      };
      let json = await send(textField, !!html);
      if (!json?.ok && html && /parse|entit/i.test(String(json?.description || ''))) {
        const plain: { text?: string; caption?: string } = {};
        if (textField.text !== undefined) plain.text = stripTags(textField.text);
        if (textField.caption !== undefined) plain.caption = stripTags(textField.caption);
        json = await send(plain, false);
      }
      if (!json?.ok) return { ok: false, error: json?.description || 'send failed' };
      return { ok: true, messageId: String(json.result?.message_id ?? '') };
    } catch (e) {
      this.logger.error('Telegram send xato: ' + (e as Error).message);
      return { ok: false, error: 'network' };
    }
  }

  private meCache: string | null = null;
  /** Bot foydalanuvchi nomi (t.me/<nom> havolasi uchun); noma'lum bo'lsa bo'sh */
  async botUsername(): Promise<string> {
    if (this.meCache !== null) return this.meCache;
    if (!this.enabled()) return '';
    try {
      const r: any = await fetch(`${this.base()}/getMe`).then((x) => x.json());
      this.meCache = String(r?.result?.username || '');
    } catch { return ''; }
    return this.meCache;
  }

  // Webhook'ni o'rnatish (admin tugmasi uchun)
  async setWebhook(url: string): Promise<{ ok: boolean; error?: string }> {
    if (!this.enabled()) return { ok: false, error: 'TELEGRAM_DISABLED' };
    try {
      const res = await fetch(`${this.base()}/setWebhook`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, secret_token: this.webhookSecret() }),
      });
      const json: any = await res.json().catch(() => null);
      return { ok: !!json?.ok, error: json?.description };
    } catch {
      return { ok: false, error: 'network' };
    }
  }

  private async call(method: string, body: Record<string, unknown>) {
    if (!this.enabled()) return { ok: false, error: 'TELEGRAM_DISABLED' };
    try {
      const res = await fetch(`${this.base()}/${method}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const json: any = await res.json().catch(() => null);
      return { ok: !!json?.ok, error: json?.description };
    } catch {
      return { ok: false, error: 'network' };
    }
  }

  /** Tugma bosilganini tasdiqlash (Telegram «soat» belgisini olib tashlaydi). */
  answerCallback(id: string) { return this.call('answerCallbackQuery', { callback_query_id: id }); }

  /** amoCRM «Реакция»: mijoz xabariga emoji reaksiya. */
  setReaction(chatId: string, messageId: string, emoji: string) {
    return this.call('setMessageReaction', { chat_id: chatId, message_id: Number(messageId), reaction: [{ type: 'emoji', emoji }] });
  }
}
