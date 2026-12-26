import { BadRequestException, Injectable } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { buildKitobSteps, KITOB_BOTS, KITOB_PIPELINE } from './kitob-salesbot-seed';

const CONFIG_KEY = 'kitob_bot_config';
const STATS_KEY = 'kitob_bot_stats';
const STATS_MAX = 50_000;
const CONFIG_MAX = 300_000;

const bad = (message: string) => new BadRequestException({ error: 'INVALID_CONFIG', message });
const isObj = (v: any) => v && typeof v === 'object' && !Array.isArray(v);
const str = (v: any) => (typeof v === 'string' ? v.trim() : '');

/** Tashqi Telegram bot (kitob) zanjirlari/ariza sozlamalari va statistikasi — AppSetting'da. */
@Injectable()
export class KitobBotService {
  constructor(private readonly prisma: PrismaService) {}

  private async load(key: string): Promise<{ data: any; at: string | null }> {
    const row = await this.prisma.appSetting.findUnique({ where: { key } });
    if (!row) return { data: null, at: null };
    try { return { data: JSON.parse(row.value), at: row.updatedAt.toISOString() }; } catch { return { data: null, at: null }; }
  }

  private async store(key: string, data: any) {
    const value = JSON.stringify(data);
    const row = await this.prisma.appSetting.upsert({ where: { key }, create: { key, value }, update: { value } });
    return row.updatedAt.toISOString();
  }

  sanitize(raw: any) {
    if (!isObj(raw)) throw bad("Sozlama obyekt bo'lishi kerak");
    if (JSON.stringify(raw).length > CONFIG_MAX) throw bad("Ma'lumot juda katta");
    const zr = raw.zanjirlar;
    if (!Array.isArray(zr) || zr.length < 1 || zr.length > 10) throw bad("Zanjirlar soni 1 dan 10 gacha bo'lishi kerak");
    const ids = new Set<string>();
    const zanjirlar = zr.map((z: any, i: number) => {
      const n = `${i + 1}-zanjir`;
      if (!isObj(z)) throw bad(`${n}: noto'g'ri`);
      const id = str(z.id);
      if (!/^[a-z0-9_-]+$/.test(id)) throw bad(`${n}: id faqat a-z, 0-9, _ va - dan iborat bo'lishi kerak`);
      if (ids.has(id)) throw bad(`${n}: id «${id}» takrorlangan`);
      ids.add(id);
      const nomi = str(z.nomi).slice(0, 200);
      if (!nomi) throw bad(`${n}: nom kiritilmagan`);
      const soat = Number(z.soat);
      if (!Number.isInteger(soat) || soat < 0 || soat > 23) throw bad(`${nomi}: soat 0 dan 23 gacha butun son bo'lishi kerak`);
      const tugma = str(z.tugma);
      if (tugma.length < 1 || tugma.length > 60) throw bad(`${nomi}: tugma matni 1..60 belgi bo'lishi kerak`);
      if (!Array.isArray(z.xabarlar) || z.xabarlar.length < 1 || z.xabarlar.length > 30) throw bad(`${nomi}: xabarlar soni 1 dan 30 gacha bo'lishi kerak`);
      const xabarlar = z.xabarlar.map((x: any, j: number) => {
        if (!isObj(x)) throw bad(`${nomi}: ${j + 1}-xabar noto'g'ri`);
        const kun = Number(x.kun);
        if (!Number.isInteger(kun) || kun < 1 || kun > 60) throw bad(`${nomi}: ${j + 1}-xabar kuni 1 dan 60 gacha butun son bo'lishi kerak`);
        const tur = x.tur === undefined || x.tur === null || x.tur === '' ? 'matn' : x.tur;
        if (tur !== 'matn' && tur !== 'video' && tur !== 'audio' && tur !== 'photo') throw bad(`${nomi}: ${kun}-kun xabar turi noto'g'ri (matn, video, audio yoki photo)`);
        const tugma = x.tugma === undefined || x.tugma === null ? true : x.tugma === true;
        let matn = str(x.matn);
        let media: string | null = null;
        if (tur === 'matn') {
          if (matn.length < 1) throw bad(`${nomi}: ${kun}-kun matni bo'sh`);
          if (matn.length > 3500) throw bad(`${nomi}: ${kun}-kun matni 3500 belgidan oshmasligi kerak (${matn.length})`);
        } else {
          const m = str(x.media);
          if (!m) throw bad(`${nomi}: ${kun}-kun uchun ${tur === 'video' ? 'video' : tur === 'photo' ? 'rasm' : 'audio'} tanlanmagan`);
          if (!/^m[0-9a-z]{4,20}$/.test(m)) throw bad(`${nomi}: ${kun}-kun media id noto'g'ri`);
          media = m;
          if (tur === 'video') matn = '';
          else if (matn.length > (tur === 'photo' ? 3500 : 1000)) throw bad(`${nomi}: ${kun}-kun ${tur === 'photo' ? 'rasm' : 'audio'} matni ${tur === 'photo' ? 3500 : 1000} belgidan oshmasligi kerak (${matn.length})`);
        }
        return { kun, tur, matn, media, tugma };
      }).sort((a: any, b: any) => a.kun - b.kun);
      return { id, nomi, trigger: str(z.trigger).slice(0, 200), faol: z.faol === true, soat, tugma, xabarlar };
    });

    const a = raw.ariza;
    if (!isObj(a)) throw bad("ariza bo'limi yo'q");
    if (!Array.isArray(a.savollar) || a.savollar.length < 1 || a.savollar.length > 12) throw bad("Ariza savollari soni 1 dan 12 gacha bo'lishi kerak");
    const keys = new Set<string>();
    const savollar = a.savollar.map((q: any, i: number) => {
      const n = `Ariza ${i + 1}-savol`;
      if (!isObj(q)) throw bad(`${n}: noto'g'ri`);
      const k = str(q.k);
      if (!/^[a-z_]+$/.test(k)) throw bad(`${n}: kalit faqat a-z va _ dan iborat bo'lishi kerak`);
      if (keys.has(k)) throw bad(`${n}: kalit «${k}» takrorlangan`);
      keys.add(k);
      const text = str(q.q);
      if (text.length < 1 || text.length > 500) throw bad(`${n}: savol matni 1..500 belgi bo'lishi kerak`);
      const out: any = { k, q: text };
      if (q.opts !== undefined && q.opts !== null) {
        if (!Array.isArray(q.opts) || q.opts.length > 8) throw bad(`${n}: variantlar ko'pi bilan 8 ta`);
        const opts = q.opts.map((o: any) => str(o)).filter(Boolean);
        if (opts.some((o: string) => o.length > 60)) throw bad(`${n}: variant 60 belgidan oshmasligi kerak`);
        if (opts.length) out.opts = opts;
      }
      if (q.tel === true) out.tel = true;
      return out;
    });
    const kirish = str(a.kirish); const tasdiq = str(a.tasdiq);
    if (kirish.length > 1000) throw bad("Kirish matni 1000 belgidan oshmasligi kerak");
    if (tasdiq.length > 1500) throw bad("Tasdiq matni 1500 belgidan oshmasligi kerak");
    return { zanjirlar, ariza: { faol: a.faol === true, kirish, savollar, tasdiq } };
  }

  async get() {
    const c = await this.load(CONFIG_KEY);
    const s = await this.load(STATS_KEY);
    return { config: c.data, stats: s.data, configUpdatedAt: c.at, statsUpdatedAt: s.at };
  }

  async saveConfig(dto: any, ifEmpty = false) {
    if (ifEmpty) {
      const cur = await this.load(CONFIG_KEY);
      if (cur.data) return { config: cur.data, configUpdatedAt: cur.at };
    }
    const config = this.sanitize(dto);
    const configUpdatedAt = await this.store(CONFIG_KEY, config);
    return { config, configUpdatedAt };
  }

  async saveStats(dto: any) {
    if (!isObj(dto)) throw new BadRequestException({ error: 'INVALID_STATS', message: "Statistika obyekt bo'lishi kerak" });
    if (JSON.stringify(dto).length > STATS_MAX) throw new BadRequestException({ error: 'TOO_LARGE', message: "Statistika 50 KB dan oshmasligi kerak" });
    const statsUpdatedAt = await this.store(STATS_KEY, dto);
    return { ok: true, statsUpdatedAt };
  }

  /**
   * kitob_bot_config.zanjirlar → CRM Salesbot'lar (nomi bo'yicha yaratadi/yangilaydi) + voronka bosqichiga «Salesbot» avtomatlashtirishi.
   * Idempotent: qayta chaqirilsa nusxa yaratmaydi. Yangi botlar active=false (enableSalesbots bilan yoqiladi).
   */
  async migrateSalesbots() {
    const cfg = (await this.load(CONFIG_KEY)).data;
    if (!cfg?.zanjirlar?.length) throw new BadRequestException({ error: 'NO_CONFIG', message: "kitob_bot_config yo'q yoki zanjirlar bo'sh" });
    const stats = (await this.load(STATS_KEY)).data;
    const media: any[] = Array.isArray(stats?.media) ? stats.media : [];
    const pipe = await this.prisma.crmPipeline.findFirst({ where: { name: KITOB_PIPELINE, archived: false } });
    if (!pipe) throw new BadRequestException({ error: 'NO_PIPELINE', message: `«${KITOB_PIPELINE}» voronkasi topilmadi` });
    const stages = await this.prisma.crmStage.findMany({ where: { pipelineId: pipe.id } });
    const out: { bot: string; botId: string; automationId: string; created: boolean }[] = [];
    for (const def of KITOB_BOTS) {
      const chain = cfg.zanjirlar.find((z: any) => z.id === def.chainId);
      if (!chain) throw new BadRequestException({ error: 'NO_CHAIN', message: `«${def.chainId}» zanjiri sozlamada yo'q` });
      const stage = stages.find((st) => st.name === def.stageName);
      if (!stage) throw new BadRequestException({ error: 'NO_STAGE', message: `«${KITOB_PIPELINE}» voronkasida «${def.stageName}» bosqichi topilmadi` });
      let built;
      try { built = buildKitobSteps(def, chain, stage.key, media); } catch (e) { throw bad((e as Error).message); }
      const data = { stepsJson: JSON.stringify(built.steps), startId: built.startId, triggersJson: '[]' };
      const exist = await this.prisma.salesbot.findFirst({ where: { name: def.name }, orderBy: { createdAt: 'asc' } });
      const botRow = exist
        ? await this.prisma.salesbot.update({ where: { id: exist.id }, data })
        : await this.prisma.salesbot.create({ data: { name: def.name, active: false, ...data } });
      const autoName = `Salesbot: ${def.name}`;
      const actionsJson = JSON.stringify([{ type: 'run_bot', botId: botRow.id, botName: def.name }]);
      const aExist = await this.prisma.automation.findFirst({ where: { name: autoName }, orderBy: { createdAt: 'asc' } });
      const auto = aExist
        ? await this.prisma.automation.update({ where: { id: aExist.id }, data: { pipelineId: pipe.id, trigger: 'created_or_enter', stageKey: stage.key, actionsJson } })
        : await this.prisma.automation.create({ data: { name: autoName, pipelineId: pipe.id, trigger: 'created_or_enter', stageKey: stage.key, actionsJson, active: true, order: (await this.prisma.automation.count()) + 1 } });
      out.push({ bot: def.name, botId: botRow.id, automationId: auto.id, created: !exist });
    }
    return { ok: true, bots: out };
  }

  /** Kitob botlarini yoqish/o'chirish (kitob o'z yuborishini to'xtatgach). */
  async enableSalesbots(active = true) {
    const r = await this.prisma.salesbot.updateMany({ where: { name: { in: KITOB_BOTS.map((b) => b.name) } }, data: { active } });
    return { ok: true, active, updated: r.count };
  }
}
