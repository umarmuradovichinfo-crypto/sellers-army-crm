import { Injectable } from '@nestjs/common';
import { createHash, randomBytes, timingSafeEqual } from 'crypto';

import { PrismaService } from '../prisma/prisma.service';

/**
 * Integratsiya API kalitlari (masalan AiROP): admin Sozlamalarda o'zi yaratadi, kalit faqat bir marta ko'rsatiladi,
 * bazada faqat sha256 xeshi saqlanadi. So'rovda `X-Api-Key: <kalit>` — kalit yaratgan foydalanuvchi huquqlari bilan ishlaydi.
 */
type KeyRow = { id: string; name: string; hash: string; userId: string; createdAt: string; lastUsedAt?: string | null };
const KEY = 'api_keys';
const PREFIX = 'kvk_';

@Injectable()
export class ApiKeysService {
  private cache: { at: number; rows: KeyRow[] } | null = null;
  constructor(private readonly prisma: PrismaService) {}

  private sha(s: string) { return createHash('sha256').update(s).digest('hex'); }

  private async rows(): Promise<KeyRow[]> {
    if (this.cache && Date.now() - this.cache.at < 30_000) return this.cache.rows;
    const r = await this.prisma.appSetting.findUnique({ where: { key: KEY } });
    let rows: KeyRow[] = [];
    try { rows = r ? JSON.parse(r.value) : []; } catch { rows = []; }
    this.cache = { at: Date.now(), rows: Array.isArray(rows) ? rows : [] };
    return this.cache.rows;
  }

  private async save(rows: KeyRow[]) {
    const value = JSON.stringify(rows);
    await this.prisma.appSetting.upsert({ where: { key: KEY }, update: { value }, create: { key: KEY, value } });
    this.cache = { at: Date.now(), rows };
  }

  async list() {
    return (await this.rows()).map(({ hash: _h, ...r }) => r);
  }

  async create(name: string, userId: string) {
    const plain = PREFIX + randomBytes(24).toString('base64url');
    const row: KeyRow = { id: randomBytes(6).toString('hex'), name: String(name || 'API kalit').slice(0, 60), hash: this.sha(plain), userId, createdAt: new Date().toISOString(), lastUsedAt: null };
    await this.save([...(await this.rows()), row]);
    return { id: row.id, name: row.name, key: plain };
  }

  async revoke(id: string) {
    const rows = await this.rows();
    await this.save(rows.filter((r) => r.id !== id));
    return { ok: true };
  }

  /** Kalit to'g'ri bo'lsa egasining userId si, aks holda null. */
  async resolve(plain: string): Promise<string | null> {
    if (!plain || !plain.startsWith(PREFIX) || plain.length > 100) return null;
    const h = Buffer.from(this.sha(plain), 'hex');
    const rows = await this.rows();
    const row = rows.find((r) => { const b = Buffer.from(r.hash, 'hex'); return b.length === h.length && timingSafeEqual(b, h); });
    if (!row) return null;
    const now = Date.now();
    if (!row.lastUsedAt || now - Date.parse(row.lastUsedAt) > 3600_000) {
      row.lastUsedAt = new Date(now).toISOString();
      this.save(rows).catch(() => null);
    }
    return row.userId;
  }
}
