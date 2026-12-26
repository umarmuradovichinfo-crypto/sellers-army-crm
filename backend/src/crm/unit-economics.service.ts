import { BadRequestException, Injectable } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

const KEY = 'unit_economics';
const TZ = 5 * 3_600_000; // Toshkent UTC+5
const DAY = 86_400_000;
const PRODUCTS = ['kitob', 'bump', 'oto1', 'oto2', 'oto3'] as const;
type Prod = (typeof PRODUCTS)[number];

export interface FixedCost { nomi: string; summa: number; valyuta: 'so\'m' | '$'; davr: 'oy' | 'yil' | 'bir martalik' }
export interface Inputs {
  usdRate: number; reklama: number; komissiyaPct: number; soliqPct: number;
  pochtaPerParcel: number; pochtaWithOto1: number; qadoqPerParcel: number;
  refunds: { count: number; amount: number };
  cost: Record<Prod, number>;
  oto1Physical: boolean;
  match: { kitob: string; bump: string; oto1: string[]; oto2: string; oto3: string };
  fixed: FixedCost[];
}

export const DEFAULT_INPUTS: Inputs = {
  usdRate: 12186.46, reklama: 0, komissiyaPct: 2, soliqPct: 5,
  pochtaPerParcel: 23300, pochtaWithOto1: 32300, qadoqPerParcel: 1500,
  refunds: { count: 0, amount: 0 },
  cost: { kitob: 40000, bump: 0, oto1: 80000, oto2: 0, oto3: 0 },
  oto1Physical: true,
  match: { kitob: '30 kunda mijoz', bump: 'mashq daftari', oto1: ['Sotuvchilar uchun kodeks'], oto2: '2027-yilda sotuv', oto3: "bo'lib to'lash" },
  fixed: [
    { nomi: 'Server', summa: 20, valyuta: '$', davr: 'oy' },
    { nomi: "Sun'iy intellekt tokenlari", summa: 100, valyuta: '$', davr: 'oy' },
    { nomi: 'Domen', summa: 25000, valyuta: "so'm", davr: 'yil' },
    { nomi: 'Ofis', summa: 0, valyuta: '$', davr: 'oy' },
  ],
};

const PIPE_BOOK = 'Kitob voronkasi';
const PIPE_MENTOR = 'Mentorlik: diagnostika';
const PAID_STAGES = ["To'landi: yuborishga tayyor", 'Yuborildi'];
const CANCEL_STAGE = 'Bekor qilindi';

const num = (v: any, def: number, max = 1e12) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.min(n, max) : def; };
const str = (v: any, def: string, max = 100) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : def);
const fmtD = (ms: number) => new Date(ms + TZ).toISOString().slice(0, 10);
const parseD = (s: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return NaN;
  const t = Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  return new Date(t).toISOString().slice(0, 10) === s ? t : NaN;
};

/** Unit-ekonomika: CRM'dagi jonli raqamlar + qo'lda kiritiladigan xarajatlar asosida P&L. */
@Injectable()
export class UnitEconomicsService {
  constructor(private readonly prisma: PrismaService) {}

  sanitize(raw: any): Inputs {
    const d = DEFAULT_INPUTS; const r = raw && typeof raw === 'object' ? raw : {};
    const cost = {} as Record<Prod, number>;
    for (const p of PRODUCTS) cost[p] = num(r.cost?.[p], d.cost[p]);
    const m = r.match || {};
    let oto1: string[] = Array.isArray(m.oto1) ? m.oto1 : typeof m.oto1 === 'string' ? m.oto1.split(',') : d.match.oto1;
    oto1 = oto1.map((x) => String(x).trim().slice(0, 100)).filter(Boolean).slice(0, 10);
    if (!oto1.length) oto1 = d.match.oto1;
    const fixed = Array.isArray(r.fixed)
      ? r.fixed.slice(0, 50).map((f: any): FixedCost => ({
        nomi: str(f?.nomi, 'Xarajat'),
        summa: num(f?.summa, 0),
        valyuta: f?.valyuta === '$' ? '$' : "so'm",
        davr: f?.davr === 'yil' ? 'yil' : f?.davr === 'bir martalik' ? 'bir martalik' : 'oy',
      }))
      : d.fixed;
    return {
      usdRate: num(r.usdRate, d.usdRate) || d.usdRate,
      reklama: num(r.reklama, d.reklama),
      komissiyaPct: num(r.komissiyaPct, d.komissiyaPct, 100),
      soliqPct: num(r.soliqPct, d.soliqPct, 100),
      pochtaPerParcel: num(r.pochtaPerParcel, d.pochtaPerParcel),
      pochtaWithOto1: num(r.pochtaWithOto1, d.pochtaWithOto1),
      qadoqPerParcel: num(r.qadoqPerParcel, d.qadoqPerParcel),
      refunds: { count: Math.round(num(r.refunds?.count, 0)), amount: num(r.refunds?.amount, 0) },
      cost,
      oto1Physical: r.oto1Physical === undefined ? d.oto1Physical : !!r.oto1Physical,
      match: {
        kitob: str(m.kitob, d.match.kitob), bump: str(m.bump, d.match.bump), oto1,
        oto2: str(m.oto2, d.match.oto2), oto3: str(m.oto3, d.match.oto3),
      },
      fixed,
    };
  }

  async loadInputs(): Promise<Inputs> {
    const row = await this.prisma.appSetting.findUnique({ where: { key: KEY } });
    let raw: any = null;
    if (row) { try { raw = JSON.parse(row.value); } catch { raw = null; } }
    return this.sanitize(raw);
  }

  async saveInputs(dto: any) {
    if (!dto || typeof dto !== 'object' || Array.isArray(dto)) throw new BadRequestException({ error: 'INVALID_INPUTS', message: "Kirish ma'lumotlari noto'g'ri" });
    if (JSON.stringify(dto).length > 20_000) throw new BadRequestException({ error: 'TOO_LARGE', message: "Ma'lumot juda katta" });
    const inputs = this.sanitize(dto);
    const value = JSON.stringify(inputs);
    await this.prisma.appSetting.upsert({ where: { key: KEY }, create: { key: KEY, value }, update: { value } });
    return { inputs };
  }

  async get(from?: string, to?: string) {
    const now = Date.now() + TZ;
    const nd = new Date(now);
    let f = from ? parseD(from) : Date.UTC(nd.getUTCFullYear(), nd.getUTCMonth(), 1);
    let t = to ? parseD(to) : from ? NaN : Date.UTC(nd.getUTCFullYear(), nd.getUTCMonth() + 1, 0);
    if (from && !to) t = Date.UTC(nd.getUTCFullYear(), nd.getUTCMonth(), nd.getUTCDate());
    if (!Number.isFinite(f) || !Number.isFinite(t)) throw new BadRequestException({ error: 'INVALID_PERIOD', message: "Sana YYYY-MM-DD ko'rinishida bo'lishi kerak" });
    if (t < f) throw new BadRequestException({ error: 'INVALID_PERIOD', message: "Boshlanish sanasi tugashdan keyin bo'lmasin" });
    const days = Math.round((t - f) / DAY) + 1;
    if (days > 800) throw new BadRequestException({ error: 'INVALID_PERIOD', message: 'Davr juda uzun' });
    const start = new Date(f - TZ); const end = new Date(t + DAY - TZ);

    const inputs = await this.loadInputs();
    const live = await this.live(inputs, start, end, days);
    const calc = this.calc(inputs, live);
    return { period: { from: fmtD(f - TZ), to: fmtD(t - TZ), days }, inputs, live, calc };
  }

  private async live(inputs: Inputs, start: Date, end: Date, days: number) {
    const [pipes, stages] = await Promise.all([
      this.prisma.crmPipeline.findMany({ select: { id: true, name: true } }),
      this.prisma.crmStage.findMany({ select: { key: true, name: true, kind: true, pipelineId: true, order: true }, orderBy: { order: 'asc' } }),
    ]);
    const book = pipes.find((p) => p.name === PIPE_BOOK);
    const mentor = pipes.find((p) => p.name === PIPE_MENTOR);
    const empty = () => ({ count: 0, revenue: 0 });
    const products = Object.fromEntries(PRODUCTS.map((p) => [p, empty()])) as Record<Prod, { count: number; revenue: number }>;
    const out = { botVisitors: 0, leads: 0, paid: 0, cancelled: 0, revenueTotal: 0, parcelsWithOto1: 0, products, mentorlik: { exists: !!mentor, stages: [] as { name: string; count: number }[], won: 0, revenue: 0 }, days, bookExists: !!book };

    if (book) {
      const st = stages.filter((s) => s.pipelineId === book.id);
      const paidKeys = new Set(st.filter((s) => PAID_STAGES.includes(s.name) || s.kind === 'won').map((s) => s.key));
      const cancelKeys = new Set(st.filter((s) => s.name === CANCEL_STAGE).map((s) => s.key));
      const leads = await this.prisma.lead.findMany({
        where: { pipelineId: book.id, createdAt: { gte: start, lt: end } },
        select: { name: true, stage: true, value: true, itemsJson: true },
      });
      const lc = (s: string) => s.toLowerCase();
      const m = inputs.match;
      for (const l of leads) {
        if (l.name.startsWith('Bot: ')) { out.botVisitors++; continue; }
        out.leads++;
        if (cancelKeys.has(l.stage)) out.cancelled++;
        if (!paidKeys.has(l.stage)) continue;
        out.paid++; out.revenueTotal += l.value;
        let items: any[] = [];
        try { const j = JSON.parse(l.itemsJson); if (Array.isArray(j)) items = j; } catch { /* bo'sh */ }
        let hasOto1 = false;
        for (const it of items) {
          const name = lc(String(it?.name || '')); const qty = Math.max(1, Number(it?.qty) || 1); const rev = (Number(it?.price) || 0) * qty;
          const hit: Prod | null = m.oto1.some((x) => name.includes(lc(x))) ? 'oto1'
            : name.includes(lc(m.oto3)) ? 'oto3' : name.includes(lc(m.oto2)) ? 'oto2'
            : name.includes(lc(m.bump)) ? 'bump' : name.includes(lc(m.kitob)) ? 'kitob' : null;
          if (!hit) continue;
          products[hit].count += qty; products[hit].revenue += rev;
          if (hit === 'oto1') hasOto1 = true;
        }
        if (hasOto1) out.parcelsWithOto1++;
      }
    }

    if (mentor) {
      const st = stages.filter((s) => s.pipelineId === mentor.id);
      const leads = await this.prisma.lead.findMany({ where: { pipelineId: mentor.id, createdAt: { gte: start, lt: end } }, select: { stage: true, value: true } });
      const cnt = new Map<string, number>();
      for (const l of leads) cnt.set(l.stage, (cnt.get(l.stage) || 0) + 1);
      out.mentorlik.stages = st.map((s) => ({ name: s.name, count: cnt.get(s.key) || 0 }));
      const won = new Set(st.filter((s) => s.kind === 'won').map((s) => s.key));
      for (const l of leads) if (won.has(l.stage)) { out.mentorlik.won++; out.mentorlik.revenue += l.value; }
    }
    return out;
  }

  calc(i: Inputs, live: Awaited<ReturnType<UnitEconomicsService['live']>>) {
    const pr = live.products;
    const productRev = PRODUCTS.reduce((s, p) => s + pr[p].revenue, 0);
    const boshqa = Math.max(0, live.revenueTotal - productRev);
    const tushum = live.revenueTotal + live.mentorlik.revenue;
    const sofTushum = tushum - i.refunds.amount;
    const cogsProducts = PRODUCTS.reduce((s, p) => s + pr[p].count * i.cost[p], 0);
    const withO = i.oto1Physical ? Math.min(live.parcelsWithOto1, live.paid) : 0;
    const pochta = (live.paid - withO) * i.pochtaPerParcel + withO * i.pochtaWithOto1;
    const qadoq = live.paid * i.qadoqPerParcel;
    const komissiya = tushum * i.komissiyaPct / 100;
    const cogs = cogsProducts + pochta + qadoq + komissiya;
    const yalpi = sofTushum - cogs;
    const fixed = i.fixed.map((f) => {
      const so = f.summa * (f.valyuta === '$' ? i.usdRate : 1);
      const monthly = f.davr === 'oy' ? so : so / 12;
      return { nomi: f.nomi, summa: Math.round(monthly * live.days / 30) };
    });
    const fixedTotal = fixed.reduce((s, f) => s + f.summa, 0);
    const operatsion = i.reklama + fixedTotal;
    const soliq = sofTushum * i.soliqPct / 100;
    const sofFoyda = yalpi - operatsion - soliq;
    const div = (a: number, b: number) => (b ? a / b : null);
    const conv = div(live.paid, live.leads);
    const contribution = div(yalpi, live.paid);
    const mWon = live.mentorlik.won;
    // diagnostika o'tgan = «o'tkazildi» bosqichi + undan keyin yozilganlar
    const mDiag = (live.mentorlik.stages.find((s) => /o'tkazildi/i.test(s.name))?.count || 0) + mWon;
    return {
      tushum: { ...Object.fromEntries(PRODUCTS.map((p) => [p, pr[p].revenue])), boshqa, mentorlik: live.mentorlik.revenue, jami: tushum },
      refunds: i.refunds.amount, sofTushum,
      tannarx: { mahsulot: cogsProducts, pochta, qadoq, komissiya, jami: cogs },
      yalpiFoyda: yalpi, yalpiMarja: div(yalpi, sofTushum),
      reklama: i.reklama, fixed, fixedTotal, operatsion, soliq, sofFoyda, sofMarja: div(sofFoyda, sofTushum),
      kpi: {
        conversion: conv,
        take: Object.fromEntries((['bump', 'oto1', 'oto2', 'oto3'] as const).map((p) => [p, div(pr[p].count, live.paid)])),
        ortachaChek: div(live.revenueTotal, live.paid),
        cac: div(i.reklama, live.paid), cpl: div(i.reklama, live.leads),
        xaridordanQoladi: contribution,
        zararsizLidNarxi: contribution !== null && conv !== null ? contribution * conv : null,
        romi: div(sofFoyda, i.reklama),
        diagnostikaMentorlik: div(mWon, mDiag),
      },
    };
  }
}
