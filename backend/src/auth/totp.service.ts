import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from 'crypto';

import { PrismaService } from '../prisma/prisma.service';

/**
 * amoCRM «Двухфакторная аутентификация»: autentifikator ilovasi (Google Authenticator, Яндекс Ключ va b.) orqali 6 xonali kod.
 * RFC 6238 (TOTP, SHA-1, 30 s, ±1 qadam). Sir app_settings'da `totp:<userId>` kalitida AES-256-GCM bilan shifrlangan holda saqlanadi.
 * Bir kodni qayta ishlatib bo'lmaydi (oxirgi qabul qilingan qadam saqlanadi).
 */
type Stored = { s: string; on: boolean; last?: number };

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function b32encode(buf: Buffer): string {
  let bits = 0, val = 0, out = '';
  for (const b of buf) { val = (val << 8) | b; bits += 8; while (bits >= 5) { out += B32[(val >>> (bits - 5)) & 31]; bits -= 5; } }
  if (bits > 0) out += B32[(val << (5 - bits)) & 31];
  return out;
}
export function b32decode(s: string): Buffer {
  const clean = s.replace(/[\s=]/g, '').toUpperCase();
  let bits = 0, val = 0; const out: number[] = [];
  for (const c of clean) { const i = B32.indexOf(c); if (i < 0) continue; val = (val << 5) | i; bits += 5; if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; } }
  return Buffer.from(out);
}
export function hotp(secret: Buffer, counter: number): string {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter));
  const h = createHmac('sha1', secret).update(msg).digest();
  const o = h[h.length - 1] & 15;
  const n = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1_000_000).padStart(6, '0');
}
const step = (ms = Date.now()) => Math.floor(ms / 30_000);

@Injectable()
export class TotpService {
  constructor(private readonly prisma: PrismaService, private readonly config: ConfigService) {}

  private key() {
    const base = this.config.get<string>('TOTP_ENC_KEY') || this.config.getOrThrow<string>('JWT_REFRESH_SECRET');
    return createHash('sha256').update(`totp:${base}`).digest();
  }
  private enc(plain: string) {
    const iv = randomBytes(12);
    const c = createCipheriv('aes-256-gcm', this.key(), iv);
    const data = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
    return [iv, c.getAuthTag(), data].map((b) => b.toString('base64')).join('.');
  }
  private dec(s: string) {
    const [iv, tag, data] = s.split('.').map((x) => Buffer.from(x, 'base64'));
    const d = createDecipheriv('aes-256-gcm', this.key(), iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(data), d.final()]).toString('utf8');
  }
  private async load(userId: string): Promise<Stored | null> {
    const row = await this.prisma.appSetting.findUnique({ where: { key: `totp:${userId}` } });
    if (!row) return null;
    try { return JSON.parse(row.value) as Stored; } catch { return null; }
  }
  private async save(userId: string, v: Stored) {
    const value = JSON.stringify(v);
    await this.prisma.appSetting.upsert({ where: { key: `totp:${userId}` }, create: { key: `totp:${userId}`, value }, update: { value } });
  }

  async isEnabled(userId: string) { return !!(await this.load(userId))?.on; }
  async status(userId: string) { return { enabled: await this.isEnabled(userId) }; }

  /** Kodni tekshiradi (±30 s). Muvaffaqiyatda qadamni saqlaydi — o'sha kod qayta o'tmaydi. */
  private async verify(userId: string, st: Stored, code: string): Promise<boolean> {
    const c = String(code || '').replace(/\s/g, '');
    if (!/^\d{6}$/.test(c)) return false;
    let secret: Buffer;
    try { secret = b32decode(this.dec(st.s)); } catch { return false; }
    const now = step();
    for (const s of [now - 1, now, now + 1]) {
      if (st.last !== undefined && s <= st.last) continue;
      const exp = Buffer.from(hotp(secret, s));
      if (timingSafeEqual(exp, Buffer.from(c))) { await this.save(userId, { ...st, last: s }); return true; }
    }
    return false;
  }

  /** Login: 2FA yoqilgan foydalanuvchi kodi. */
  async check(userId: string, code: string) {
    const st = await this.load(userId);
    if (!st?.on) return true;
    return this.verify(userId, st, code);
  }

  /** Yangi sir (hali yoqilmagan) — ilovaga qo'shish uchun otpauth manzili. */
  async setup(userId: string, email: string) {
    const cur = await this.load(userId);
    if (cur?.on) throw new BadRequestException({ error: 'TOTP_ON', message: "Ikki bosqichli kirish allaqachon yoqilgan" });
    const secret = b32encode(randomBytes(20));
    await this.save(userId, { s: this.enc(secret), on: false });
    const issuer = 'Kvant Consulting CRM';
    const otpauth = `otpauth://totp/${encodeURIComponent(`${issuer}:${email}`)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
    return { secret, otpauth };
  }

  async enable(userId: string, code: string) {
    const st = await this.load(userId);
    if (!st) throw new BadRequestException({ error: 'TOTP_NO_SETUP', message: 'Avval kalitni yarating' });
    if (st.on) return { enabled: true };
    if (!(await this.verify(userId, st, code))) throw new BadRequestException({ error: 'TOTP_INVALID', message: "Kod noto'g'ri" });
    const fresh = (await this.load(userId))!;
    await this.save(userId, { ...fresh, on: true });
    return { enabled: true };
  }

  async disable(userId: string, code: string) {
    const st = await this.load(userId);
    if (!st?.on) return { enabled: false };
    if (!(await this.verify(userId, st, code))) throw new BadRequestException({ error: 'TOTP_INVALID', message: "Kod noto'g'ri" });
    await this.prisma.appSetting.delete({ where: { key: `totp:${userId}` } });
    return { enabled: false };
  }

  /** Administrator xodimning 2FA'sini o'chiradi (telefon yo'qolganda). */
  async reset(userId: string) {
    await this.prisma.appSetting.deleteMany({ where: { key: `totp:${userId}` } });
    return { enabled: false };
  }
}
