import { BillingService } from '../billing/billing.service';
import { BadRequestException, Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';

import type { AuthUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { LeaderService } from '../common/leader.service';
import { ActivityService } from './activity.service';
import { AutomationService } from './automation.service';
import { ChatService } from './chat.service';
import type { ChatSendOpts } from './chat.service';
import { webhookUrlProblem } from './webhook-guard';

/*
 * amoCRM Salesbot. Bot — qadamlar grafi:
 *   message    — xabar (+ tugmalar); tugma yoki «javobni kutish» bo'lsa mijoz javobini kutadi
 *   action     — amallar (bosqich, mas'ul, teg, vazifa, maydon… — avtomatlashtirish amallari)
 *   note       — ichki xabar (operatorlarga eslatma)
 *   condition  — shartlar bo'yicha tarmoqlar + «aks holda»
 *   validator  — oxirgi javobni tekshirish (email, telefon, raqam); noto'g'ri bo'lsa xato matni va qayta kutish
 *   pause      — kutish (daqiqa/soat/kun) yoki unit 'until': {days, hour} — Toshkent vaqti bilan N kundan keyin soat HH:00 gacha
 *   distribute — mas'ulni navbat bilan taqsimlash
 *   start_bot  — boshqa botni ishga tushirish
 *   stop       — botni to'xtatish
 *   reaction   — mijozning oxirgi xabariga reaksiya
 *   code       — «Свой шаг (код)»: JSON qadamlar ro'yxati ketma-ket bajariladi
 *   widget     — «Виджеты»: ulangan integratsiya (Webhook) qadami
 *   interrupt  — «Прерыватель»: bot javob kutayotganda mijoz kalit so'z yozsa, shu tarmoqqa o'tadi (butun bot bo'yicha)
 */
export type BotStep = Record<string, any> & { id: string; type: string };

const STEP_TYPES = ['message', 'action', 'note', 'condition', 'validator', 'pause', 'distribute', 'start_bot', 'stop', 'reaction', 'code', 'widget', 'interrupt'];
// «Свой шаг (код)» ichida ishlatiladigan (javob kutmaydigan) qadamlar
const CODE_TYPES = ['message', 'action', 'note', 'reaction', 'distribute', 'widget'];
const TRIGGER_TYPES = ['stage_enter', 'lead_created', 'message_in'];
const MAX_STEPS = 40; // bitta yurishda (cheksiz aylanishdan himoya)
const ACTIVE = ['running', 'waiting', 'paused'];

const parse = <T>(s: string | null | undefined, fb: T): T => { try { return JSON.parse(s || '') as T; } catch { return fb; } };
const norm = (s: unknown) => String(s ?? '').trim().toLowerCase();
const TASHKENT_MS = 5 * 3_600_000; // Asia/Tashkent = UTC+5 (yozgi vaqt yo'q)
/** Pauza «until»: Toshkent bo'yicha bugungi sanadan `days` kun keyin soat `hour`:00; days=0 va soat o'tgan bo'lsa — ertaga. */
export function untilTashkent(now: Date, days: number, hour: number): Date {
  const d = Math.min(60, Math.max(0, Math.floor(Number(days) || 0)));
  const h = Math.min(23, Math.max(0, Math.floor(Number(hour) || 0)));
  const local = new Date(now.getTime() + TASHKENT_MS); // UTC maydonlari = Toshkent devor soati
  const target = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + d, h, 0, 0) - TASHKENT_MS;
  return new Date(d === 0 && target <= now.getTime() ? target + 86_400_000 : target);
}
/** Qadam tugmalari: 'reply' (kind yo'q — eski xatti-harakat) javob kutadi; 'url' va 'keyboard' kutmaydi. */
const btnKind = (b: any): 'reply' | 'url' | 'keyboard' => (b?.kind === 'url' ? 'url' : b?.kind === 'keyboard' ? 'keyboard' : 'reply');
const MEDIA_FILE_ID = /^[\w-]{10,200}$/;
const BOT_USER: AuthUser = { id: '', name: 'Salesbot', email: '', initials: 'SB', role: 'bot', permissions: [] };

@Injectable()
export class SalesbotService implements OnModuleInit {
  private readonly logger = new Logger('Salesbot');

  constructor(
    private readonly leader: LeaderService,
    private readonly prisma: PrismaService,
    private readonly automation: AutomationService,
    private readonly chat: ChatService,
    private readonly activity: ActivityService,
    private readonly billing: BillingService,
  ) {}

  onModuleInit() {
    this.automation.salesbot = {
      onEvent: (event, leadId) => this.onEvent(event, leadId),
      onReply: (leadId, text) => this.onReply(leadId, text),
      run: async (botId, leadId) => {
        // voronka avtomatlashtirishi/«Типовые вопросы» faqat yoqilgan botni ishga tushiradi (o'chirilgan bot — hech narsa qilmaydi)
        const b = await this.prisma.salesbot.findUnique({ where: { id: botId }, select: { active: true } });
        if (b && !b.active) return;
        await this.start(botId, leadId);
      },
    };
    // pauzadan qaytish
    const t = setInterval(() => this.leader.guard(() => this.tick()).catch((e) => this.logger.warn('tick: ' + (e as Error).message)), 30_000);
    t.unref?.();
  }

  // ── CRUD ──
  private view(b: any, stats?: { total: number; active: number; done: number }) {
    return {
      id: b.id, name: b.name, active: b.active, startId: b.startId,
      steps: parse<BotStep[]>(b.stepsJson, []), triggers: parse<any[]>(b.triggersJson, []),
      createdAt: b.createdAt, updatedAt: b.updatedAt,
      ...(stats ? { stats: { ...stats, conversion: stats.total ? Math.round((stats.done / stats.total) * 100) : 0 } } : {}),
    };
  }

  async list() {
    const bots = await this.prisma.salesbot.findMany({ orderBy: { createdAt: 'desc' } });
    const rows = await this.prisma.salesbotRun.groupBy({ by: ['botId', 'state'], _count: { _all: true } });
    const st = new Map<string, { total: number; active: number; done: number }>();
    for (const r of rows) {
      const s = st.get(r.botId) || { total: 0, active: 0, done: 0 };
      s.total += r._count._all;
      if (ACTIVE.includes(r.state)) s.active += r._count._all;
      if (r.state === 'done') s.done += r._count._all;
      st.set(r.botId, s);
    }
    const linked = await this.linkedMap();
    return { bots: bots.map((b) => ({ ...this.view(b, st.get(b.id) || { total: 0, active: 0, done: 0 }), linked: linked.get(b.id) || [] })) };
  }

  async get(id: string) {
    const b = await this.prisma.salesbot.findUnique({ where: { id } });
    if (!b) throw new NotFoundException({ error: 'NOT_FOUND', message: 'Bot topilmadi' });
    return { bot: { ...this.view(b), linked: (await this.linkedMap()).get(id) || [] } };
  }

  /** Faol avtomatlashtirishlar (run_bot) → botId bo'yicha bog'langan triggerlar (amoCRM «Переход в этап») */
  private async linkedMap() {
    const out = new Map<string, any[]>();
    const autos = await this.prisma.automation.findMany({ where: { active: true }, orderBy: { order: 'asc' } });
    const withBot = autos.filter((a: any) => /run_bot/.test(a.actionsJson || ''));
    if (!withBot.length) return out;
    const [stages, pipes] = await Promise.all([this.prisma.crmStage.findMany(), this.prisma.crmPipeline.findMany()]);
    const sn = new Map<string, string>(stages.map((x: any) => [x.key, x.name] as [string, string]));
    const pn = new Map<string, string>(pipes.map((x: any) => [x.id, x.name] as [string, string]));
    for (const a of withBot) {
      for (const act of parse<any[]>(a.actionsJson, [])) {
        if (act?.type !== 'run_bot' || !act.botId) continue;
        const l = out.get(String(act.botId)) || [];
        l.push({ automationId: a.id, pipelineId: a.pipelineId || null, pipelineName: (a.pipelineId && pn.get(a.pipelineId)) || '', stageKey: a.stageKey || null, stageName: (a.stageKey && sn.get(a.stageKey)) || '', trigger: a.trigger });
        out.set(String(act.botId), l);
      }
    }
    return out;
  }

  private clean(dto: any) {
    const steps: BotStep[] = Array.isArray(dto.steps) ? dto.steps : [];
    const ids = new Set<string>();
    for (const s of steps) {
      if (!s || typeof s.id !== 'string' || !STEP_TYPES.includes(s.type)) throw new BadRequestException({ error: 'BAD_STEP', message: `Noma'lum qadam: ${s?.type}` });
      if (ids.has(s.id)) throw new BadRequestException({ error: 'BAD_STEP', message: 'Qadam ID takrorlangan' });
      ids.add(s.id);
      if (s.type === 'message' && s.media) {
        const m = s.media;
        if (!m || (m.tur !== 'video' && m.tur !== 'audio' && m.tur !== 'photo') || !MEDIA_FILE_ID.test(String(m.fileId || ''))) throw new BadRequestException({ error: 'BAD_MEDIA', message: "Xabar medias noto'g'ri (tur video/audio/photo va fileId kerak)" });
      }
      if (s.type === 'pause' && s.unit === 'until') {
        const days = Number(s.days); const hour = Number(s.hour);
        if (!Number.isInteger(days) || days < 0 || days > 60 || !Number.isInteger(hour) || hour < 0 || hour > 23) throw new BadRequestException({ error: 'BAD_PAUSE', message: "Pauza: kun 0..60, soat 0..23 butun son bo'lishi kerak" });
      }
      if (s.type === 'code') this.codeSteps(s);
      if (s.type === 'widget' && s.widget === 'webhook') {
        const pr = webhookUrlProblem(s.url);
        if (pr) throw new BadRequestException({ error: 'BAD_URL', message: `Webhook URL: ${pr}` });
      }
    }
    const triggers = (Array.isArray(dto.triggers) ? dto.triggers : []).filter((t: any) => t && TRIGGER_TYPES.includes(t.type));
    const startId = dto.startId && ids.has(dto.startId) ? dto.startId : null;
    return { stepsJson: JSON.stringify(steps).slice(0, 500_000), triggersJson: JSON.stringify(triggers), startId };
  }

  async create(dto: any, user?: AuthUser) {
    const name = String(dto?.name || '').trim().slice(0, 200) || 'Salesbot';
    const b = await this.prisma.salesbot.create({ data: { name, active: dto?.active !== false, ...this.clean(dto || {}), createdById: user?.id || null } });
    return { bot: this.view(b) };
  }

  async update(id: string, dto: any) {
    await this.get(id);
    const data: Record<string, unknown> = {};
    if (dto.name !== undefined) data.name = String(dto.name).trim().slice(0, 200) || 'Salesbot';
    if (dto.active !== undefined) data.active = !!dto.active;
    if (dto.steps !== undefined) {
      // faqat qadamlar yuborilsa — boshlang'ich qadam va triggerlar o'chib ketmasin
      const cur = await this.prisma.salesbot.findUnique({ where: { id } });
      const full = {
        ...dto,
        startId: dto.startId !== undefined ? dto.startId : cur?.startId,
        triggers: dto.triggers !== undefined ? dto.triggers : parse<any[]>(cur?.triggersJson, []),
      };
      Object.assign(data, this.clean(full));
    }
    const b = await this.prisma.salesbot.update({ where: { id }, data });
    return { bot: this.view(b) };
  }

  async remove(id: string) {
    // bot o'chirilsa uning barcha ishga tushishlari ham (yetim yozuvlar qolmasin)
    await this.prisma.salesbotRun.deleteMany({ where: { botId: id } });
    await this.prisma.salesbot.delete({ where: { id } }).catch(() => undefined);
    return { ok: true };
  }

  async leadRuns(leadId: string) {
    const runs = await this.prisma.salesbotRun.findMany({ where: { leadId }, orderBy: { createdAt: 'desc' }, take: 20 });
    const bots = await this.prisma.salesbot.findMany({ where: { id: { in: [...new Set(runs.map((r) => r.botId))] } }, select: { id: true, name: true } });
    const bn = new Map(bots.map((b) => [b.id, b.name]));
    return { runs: runs.map((r) => ({ id: r.id, botId: r.botId, botName: bn.get(r.botId) || '—', state: r.state, error: r.error, createdAt: r.createdAt })) };
  }

  async stopLead(leadId: string) {
    const r = await this.prisma.salesbotRun.updateMany({ where: { leadId, state: { in: ACTIVE } }, data: { state: 'stopped' } });
    return { stopped: r.count };
  }

  // ── Ishga tushirish ──
  async start(botId: string, leadId: string) {
    const bot = await this.prisma.salesbot.findUnique({ where: { id: botId } });
    if (!bot) throw new NotFoundException({ error: 'NOT_FOUND', message: 'Bot topilmadi' });
    if (!(await this.prisma.lead.findUnique({ where: { id: leadId }, select: { id: true } }))) throw new NotFoundException({ error: 'NOT_FOUND', message: 'Bitim topilmadi' });
    // cheksiz aylanishdan himoya (start_bot o'ziga yoki A→B→A): bitta bitimda 1 daqiqada 20 tadan ortiq yurish bo'lmasin
    const recent = await this.prisma.salesbotRun.count({ where: { leadId, createdAt: { gte: new Date(Date.now() - 60_000) } } });
    if (recent >= 20) {
      await this.activity.record(leadId, 'automation', { actorName: 'Salesbot', text: `Salesbot to'xtatildi (juda ko'p qayta ishga tushish): ${bot.name}`, data: { botId } });
      return { runId: null as string | null };
    }
    // bitta bitimda bitta bot bir vaqtda bir marta
    await this.prisma.salesbotRun.updateMany({ where: { leadId, botId, state: { in: ACTIVE } }, data: { state: 'stopped' } });
    const run = await this.prisma.salesbotRun.create({ data: { botId, leadId, stepId: bot.startId, state: 'running' } });
    await this.activity.record(leadId, 'automation', { actorName: 'Salesbot', text: `Salesbot ishga tushdi: ${bot.name}`, data: { botId } });
    await this.advance(run.id, bot.startId);
    return { runId: run.id };
  }

  private async onEvent(event: string, leadId: string) {
    if (!TRIGGER_TYPES.includes(event)) return;
    const bots = await this.prisma.salesbot.findMany({ where: { active: true } });
    if (!bots.length) return;
    const lead = await this.prisma.lead.findUnique({ where: { id: leadId }, select: { stage: true, pipelineId: true } });
    if (!lead) return;
    for (const b of bots) {
      const hit = parse<any[]>(b.triggersJson, []).some((t) => t.type === event && (event !== 'stage_enter' || (
        (t.pipelineId || 'main') === (lead.pipelineId || 'main') && (!t.stageKey || t.stageKey === lead.stage))));
      if (!hit) continue;
      const busy = await this.prisma.salesbotRun.count({ where: { leadId, botId: b.id, state: { in: ACTIVE } } });
      if (busy) continue;
      await this.start(b.id, leadId).catch((e) => this.logger.warn(`start ${b.id}: ${(e as Error).message}`));
    }
  }

  /** Mijoz javobi: shu bitimda javob kutayotgan bot bo'lsa davom ettiradi. */
  private async onReply(leadId: string, text: string): Promise<boolean> {
    if (!(await this.billing.allows('automation'))) return false;
    const run = await this.prisma.salesbotRun.findFirst({ where: { leadId, state: 'waiting' }, orderBy: { updatedAt: 'desc' } });
    if (!run) return false;
    const bot = await this.prisma.salesbot.findUnique({ where: { id: run.botId } });
    const steps = parse<BotStep[]>(bot?.stepsJson, []);
    const step = steps.find((s) => s.id === run.stepId);
    if (!bot || !step) { await this.finish(run.id, 'error', 'Qadam topilmadi'); return true; }
    const vars = { ...parse<Record<string, any>>(run.varsJson, {}), lastReply: text };
    await this.prisma.salesbotRun.update({ where: { id: run.id }, data: { varsJson: JSON.stringify(vars), state: 'running' } });
    // «Прерыватель»: kalit so'z — bot qayerda kutayotganidan qat'i nazar shu tarmoqqa o'tadi
    const t0 = norm(text);
    for (const it of steps.filter((x) => x.type === 'interrupt')) {
      const hit = (it.rules || []).find((r: any) => String(r.keyword || '').split(',').map(norm).filter(Boolean).some((k: string) => t0 === k || t0.includes(k)));
      if (hit) { await this.advance(run.id, hit.next || null); return true; }
    }
    let next: string | null = null;
    if (step.type === 'message') {
      const btns: any[] = (Array.isArray(step.buttons) ? step.buttons : []).filter((b: any) => btnKind(b) === 'reply');
      const t = norm(text);
      const hit = btns.find((b, i) => norm(b.label) === t || t === String(i + 1));
      next = hit ? hit.next || null : btns.length ? step.elseNext || step.next || null : step.next || null;
    } else if (step.type === 'validator') {
      const r = await this.validate(run.id, step, leadId, text);
      if (r === undefined) return true; // xato matni yuborildi — qayta javob kutilmoqda
      next = r;
    }
    await this.advance(run.id, next);
    return true;
  }

  private async tick() {
    if (!(await this.billing.allows('automation'))) return;
    const due = await this.prisma.salesbotRun.findMany({ where: { state: 'paused', resumeAt: { lte: new Date() } }, take: 50 });
    for (const r of due) {
      const bot = await this.prisma.salesbot.findUnique({ where: { id: r.botId } });
      const step = parse<BotStep[]>(bot?.stepsJson, []).find((s) => s.id === r.stepId);
      await this.prisma.salesbotRun.update({ where: { id: r.id }, data: { state: 'running', resumeAt: null } });
      await this.advance(r.id, step?.next || null);
    }
  }

  private async finish(runId: string, state: 'done' | 'stopped' | 'error', error?: string) {
    await this.prisma.salesbotRun.update({ where: { id: runId }, data: { state, error: error || null } });
  }

  /** Qadamlarni bajarish: kutish/pauza yoki oxirigacha. */
  private async advance(runId: string, stepId: string | null) {
    const run = await this.prisma.salesbotRun.findUnique({ where: { id: runId } });
    if (!run) return;
    const bot = await this.prisma.salesbot.findUnique({ where: { id: run.botId } });
    const steps = new Map(parse<BotStep[]>(bot?.stepsJson, []).map((s) => [s.id, s]));
    let cur = stepId;
    for (let i = 0; i < MAX_STEPS; i++) {
      if (!cur) return this.finish(runId, 'done');
      const step = steps.get(cur);
      if (!step) return this.finish(runId, 'error', 'Qadam topilmadi');
      await this.prisma.salesbotRun.update({ where: { id: runId }, data: { stepId: step.id } });
      try {
        const r = await this.exec(run.id, run.leadId, step, bot!.name);
        if (r === 'wait' || r === 'pause' || r === 'end') return;
        cur = r;
      } catch (e) {
        const msg = (e as Error).message || 'xato';
        await this.activity.record(run.leadId, 'automation', { actorName: 'Salesbot', text: `Salesbot (${bot!.name}): xato — ${msg}`, data: { botId: run.botId } });
        return this.finish(runId, 'error', msg.slice(0, 300));
      }
    }
    return this.finish(runId, 'error', 'Qadamlar soni chegaradan oshdi (aylanish)');
  }

  /** Qadam natijasi: keyingi qadam ID, null (tugadi), 'wait' | 'pause' | 'end'. */
  private async exec(runId: string, leadId: string, step: BotStep, botName: string): Promise<string | null | 'wait' | 'pause' | 'end'> {
    const vars = parse<Record<string, any>>((await this.prisma.salesbotRun.findUnique({ where: { id: runId } }))?.varsJson, {});
    switch (step.type) {
      case 'message': {
        const all: any[] = Array.isArray(step.buttons) ? step.buttons.filter((b: any) => String(b?.label || '').trim()) : [];
        const btns = all.filter((b) => btnKind(b) === 'reply');
        const urlButtons = all.filter((b) => btnKind(b) === 'url' && /^https?:\/\//i.test(String(b.url || ''))).map((b) => ({ text: String(b.label), url: String(b.url), webApp: !!b.webApp }));
        const keyboard = all.filter((b) => btnKind(b) === 'keyboard').map((b) => String(b.label));
        const media = step.media && step.media.fileId && (step.media.tur === 'video' || step.media.tur === 'audio' || step.media.tur === 'photo') ? step.media : null;
        const text = media?.tur === 'video' ? '' : await this.render(String(step.text || ''), leadId, vars);
        const html = step.html === true || /<\/?(b|i)>/i.test(text);
        await this.say(leadId, text, botName, { buttons: btns.map((b) => String(b.label)), urlButtons, keyboard, media, html });
        // faqat «reply» tugma (yoki «javobni kutish») javob kutadi; url/klaviatura tugmalari kutmaydi
        if (btns.length || step.wait) {
          await this.prisma.salesbotRun.update({ where: { id: runId }, data: { state: 'waiting' } });
          return 'wait';
        }
        return step.next || null;
      }
      case 'reaction':
        await this.chat.react(leadId, String(step.emoji || '👍')).catch((e) => this.activity.record(leadId, 'automation', { actorName: 'Salesbot', text: `Salesbot (${botName}): reaksiya qo'yilmadi — ${(e as Error).message}` }));
        return step.next || null;
      case 'code':
        for (const sub of this.codeSteps(step)) await this.exec(runId, leadId, { ...sub, next: null }, botName);
        return step.next || null;
      case 'interrupt': // oqimda uchrasa — shunchaki keyingisi (kalit so'zlar onReply'da tekshiriladi)
        return step.next || null;
      case 'widget':
        if (step.widget === 'webhook' && step.url) await this.automation.runActions([{ type: 'webhook', url: String(step.url) }], leadId, `Salesbot: ${botName}`);
        return step.next || null;
      case 'action':
        await this.automation.runActions(Array.isArray(step.actions) ? step.actions : [], leadId, `Salesbot: ${botName}`);
        return step.next || null;
      case 'note':
        await this.automation.runActions([{ type: 'add_note', text: await this.render(String(step.text || ''), leadId, vars) }], leadId, `Salesbot: ${botName}`);
        return step.next || null;
      case 'condition': {
        const lead = await this.prisma.lead.findUnique({ where: { id: leadId } });
        for (const br of Array.isArray(step.branches) ? step.branches : []) {
          if (this.matches(br.rules || [], lead, vars)) return br.next || null;
        }
        return step.elseNext || null;
      }
      case 'validator': {
        const r = await this.validate(runId, step, leadId, String(vars.lastReply ?? ''));
        return r === undefined ? 'wait' : r;
      }
      case 'pause': {
        if (step.unit === 'until') {
          await this.prisma.salesbotRun.update({ where: { id: runId }, data: { state: 'paused', resumeAt: untilTashkent(new Date(), step.days, step.hour) } });
          return 'pause';
        }
        const n = Math.max(1, Number(step.amount) || 1);
        const ms = n * (step.unit === 'day' ? 86_400_000 : step.unit === 'hour' ? 3_600_000 : 60_000);
        await this.prisma.salesbotRun.update({ where: { id: runId }, data: { state: 'paused', resumeAt: new Date(Date.now() + ms) } });
        return 'pause';
      }
      case 'distribute': {
        const users: string[] = (Array.isArray(step.userIds) ? step.userIds : []).filter(Boolean);
        if (users.length) {
          const key = `bot_rr:${step.id}`;
          const row = await this.prisma.appSetting.findUnique({ where: { key } });
          const idx = (Number(row?.value) || 0) % users.length;
          await this.automation.runActions([{ type: 'change_assignee', userId: users[idx] }], leadId, `Salesbot: ${botName}`);
          await this.prisma.appSetting.upsert({ where: { key }, create: { key, value: String(idx + 1) }, update: { value: String(idx + 1) } });
        }
        return step.next || null;
      }
      case 'start_bot':
        await this.finish(runId, 'done');
        if (step.botId) await this.start(String(step.botId), leadId);
        return 'end';
      case 'stop':
        await this.finish(runId, 'stopped');
        return 'end';
      default:
        return step.next || null;
    }
  }

  /** undefined — xato matni yuborildi va qayta javob kutilmoqda; aks holda keyingi qadam. */
  private async validate(runId: string, step: BotStep, leadId: string, text: string): Promise<string | null | undefined> {
    const v = String(text || '').trim();
    const ok = step.kind === 'email' ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
      : step.kind === 'phone' ? v.replace(/\D/g, '').length >= 9
        : step.kind === 'number' ? /^-?\d+([.,]\d+)?$/.test(v)
          : v.length > 0;
    if (ok) {
      // to'g'ri qiymatni bitim maydoniga yozish (ixtiyoriy)
      if (step.saveTo) await this.automation.runActions([{ type: 'change_field', field: step.saveTo, value: v }], leadId, 'Salesbot').catch(() => undefined);
      return step.validNext || step.next || null;
    }
    if (step.invalidNext) return step.invalidNext;
    if (step.errorText) await this.say(leadId, String(step.errorText), 'Salesbot');
    await this.prisma.salesbotRun.update({ where: { id: runId }, data: { state: 'waiting', stepId: step.id } });
    return undefined;
  }

  private matches(rules: any[], lead: any, vars: Record<string, any>): boolean {
    if (!lead) return false;
    const custom = parse<Record<string, any>>(lead.customJson, {});
    const tags = parse<string[]>(lead.tagsJson, []);
    return rules.every((r) => {
      const f = String(r.field || '');
      const val = f === 'reply' ? vars.lastReply : f === 'stage' ? lead.stage : f === 'tag' ? tags : f === 'value' ? lead.value
        : f === 'source' ? lead.source : f === 'assignee' ? lead.assigneeId : f.startsWith('cf:') ? custom[f.slice(3)] : undefined;
      const target = String(r.value ?? '');
      switch (r.op) {
        case 'eq': return Array.isArray(val) ? val.map(norm).includes(norm(target)) : norm(val) === norm(target);
        case 'ne': return Array.isArray(val) ? !val.map(norm).includes(norm(target)) : norm(val) !== norm(target);
        case 'contains': return (Array.isArray(val) ? val.join(' ') : norm(val)).toLowerCase().includes(norm(target));
        case 'gt': return Number(val) > Number(target);
        case 'lt': return Number(val) < Number(target);
        case 'empty': return val === undefined || val === null || val === '' || (Array.isArray(val) && !val.length);
        case 'not_empty': return !(val === undefined || val === null || val === '' || (Array.isArray(val) && !val.length));
        default: return false;
      }
    });
  }

  /** Xabar yuborish. Bitimda faol chat bo'lmasa — amoCRM kabi bot to'xtamaydi, lentaga «faol chat yo'q» yoziladi. */
  private async say(leadId: string, text: string, botName: string, opts: ChatSendOpts = {}) {
    if (!text.trim() && !opts.media) return;
    await this.chat.sendMessage(leadId, text, BOT_USER, opts).catch((e) => {
      const code = (e as any)?.response?.error;
      const why = code === 'NO_CHAT' ? "bitimda faol chat yo'q" : (e as Error).message;
      return this.activity.record(leadId, 'automation', { actorName: 'Salesbot', text: `Salesbot (${botName}): xabar yuborilmadi — ${why}` });
    });
  }

  /** «Свой шаг (код)»: JSON massiv — [{type:'message',text:'…'}, {type:'action',actions:[…]}, …]. */
  private codeSteps(step: BotStep): BotStep[] {
    let arr: any;
    try { arr = JSON.parse(String(step.code || '[]')); } catch { throw new BadRequestException({ error: 'BAD_CODE', message: "«Свой шаг»: JSON noto'g'ri" }); }
    if (!Array.isArray(arr)) throw new BadRequestException({ error: 'BAD_CODE', message: "«Свой шаг»: qadamlar massivi kutilmoqda" });
    return arr.map((x, i) => {
      if (!x || !CODE_TYPES.includes(x.type)) throw new BadRequestException({ error: 'BAD_CODE', message: `«Свой шаг»: ${i + 1}-qadam turi ruxsat etilmagan (${x?.type})` });
      return { ...x, id: `${step.id}:${i}`, buttons: [], wait: false };
    });
  }

  /** {{name}}, {{phone}}, {{reply}} kabi o'zgaruvchilar. */
  private async render(text: string, leadId: string, vars: Record<string, any>) {
    if (!text.includes('{{')) return text;
    const lead = await this.prisma.lead.findUnique({ where: { id: leadId } });
    const map: Record<string, unknown> = { name: lead?.name, phone: lead?.phone, email: lead?.email, company: lead?.company, budget: lead?.value, reply: vars.lastReply };
    return text.replace(/\{\{\s*(\w+)\s*\}\}/g, (_m, k) => String(map[k] ?? ''));
  }
}
