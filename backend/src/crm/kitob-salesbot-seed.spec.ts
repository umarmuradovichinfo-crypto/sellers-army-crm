jest.mock('../prisma/prisma.service', () => ({ PrismaService: class {} }));
import { KitobBotService } from './kitob-bot.service';
import { buildKitobSteps, KITOB_BOTS } from './kitob-salesbot-seed';

/** Xotirada ishlaydigan soxta prisma (appSetting, crmPipeline, crmStage, salesbot, automation) */
function fake() {
  const db: any = { settings: new Map<string, string>(), bots: [] as any[], autos: [] as any[] };
  let id = 0;
  const prisma: any = {
    appSetting: {
      findUnique: async ({ where }: any) => (db.settings.has(where.key) ? { value: db.settings.get(where.key), updatedAt: new Date() } : null),
      upsert: async ({ where, create }: any) => { db.settings.set(where.key, create.value); return { updatedAt: new Date() }; },
    },
    crmPipeline: { findFirst: async () => ({ id: 'P1', name: 'Kitob voronkasi' }) },
    crmStage: { findMany: async () => [{ key: 'st_new', name: "Yangi lid: to'lamagan" }, { key: 'st_paid', name: "To'landi: yuborishga tayyor" }] },
    salesbot: {
      findFirst: async ({ where }: any) => db.bots.find((b: any) => b.name === where.name) || null,
      create: async ({ data }: any) => { const b = { id: `b${++id}`, createdAt: new Date(), ...data }; db.bots.push(b); return b; },
      update: async ({ where, data }: any) => { const b = db.bots.find((x: any) => x.id === where.id); Object.assign(b, data); return b; },
      updateMany: async ({ where, data }: any) => { const l = db.bots.filter((b: any) => where.name.in.includes(b.name)); l.forEach((b: any) => Object.assign(b, data)); return { count: l.length }; },
    },
    automation: {
      findFirst: async ({ where }: any) => db.autos.find((a: any) => a.name === where.name) || null,
      count: async () => db.autos.length,
      create: async ({ data }: any) => { const a = { id: `a${++id}`, createdAt: new Date(), ...data }; db.autos.push(a); return a; },
      update: async ({ where, data }: any) => { const a = db.autos.find((x: any) => x.id === where.id); Object.assign(a, data); return a; },
    },
  };
  return { db, svc: new KitobBotService(prisma) };
}
const config = () => ({
  zanjirlar: [
    { id: 'eslatma', nomi: 'Eslatma', soat: 10, tugma: 'Buyurtma', xabarlar: [{ kun: 1, tur: 'matn', matn: '<b>1</b>', media: null, tugma: true }, { kun: 2, tur: 'matn', matn: '2', media: null, tugma: false }] },
    { id: 'mentorlik', nomi: 'Mentorlik', soat: 9, tugma: 'Bepul diagnostikaga yozilish', xabarlar: [
      { kun: 1, tur: 'video', matn: '', media: 'mvid01', tugma: true }, { kun: 1, tur: 'audio', matn: 'cap', media: 'maud01', tugma: false }, { kun: 3, tur: 'matn', matn: 'uch', media: null, tugma: true }] },
  ],
  ariza: {},
});
const stats = { media: [{ id: 'mvid01', tur: 'video', nom: 'V', davomiylik: 20, file_id: 'VIDFILEID12345' }, { id: 'maud01', tur: 'audio', nom: 'A', davomiylik: 30, file_id: 'AUDFILEID12345' }] };
const put = (db: any) => { db.settings.set('kitob_bot_config', JSON.stringify(config())); db.settings.set('kitob_bot_stats', JSON.stringify(stats)); };

describe('KitobBotService.migrateSalesbots', () => {
  it('2 ta nofaol bot + 2 ta run_bot avtomatlashtirish yaratadi, ikkinchi chaqiruv nusxa yaratmaydi', async () => {
    const { db, svc } = fake(); put(db);
    const r1 = await svc.migrateSalesbots();
    expect(r1.bots.map((b) => b.created)).toEqual([true, true]);
    expect(db.bots).toHaveLength(2);
    expect(db.bots.every((b: any) => b.active === false && b.triggersJson === '[]')).toBe(true);
    expect(db.autos).toHaveLength(2);
    expect(db.autos[0]).toMatchObject({ name: 'Salesbot: Kitob olmaganlar: 3 kunlik eslatma', pipelineId: 'P1', trigger: 'created_or_enter', stageKey: 'st_new', active: true });
    expect(db.autos[1]).toMatchObject({ stageKey: 'st_paid' });
    expect(JSON.parse(db.autos[0].actionsJson)).toEqual([{ type: 'run_bot', botId: db.bots[0].id, botName: db.bots[0].name }]);
    const ids = db.bots.map((b: any) => b.id);
    const r2 = await svc.migrateSalesbots();
    expect(r2.bots.map((b) => b.created)).toEqual([false, false]);
    expect(db.bots).toHaveLength(2);
    expect(db.autos).toHaveLength(2);
    expect(db.bots.map((b: any) => b.id)).toEqual(ids);
  });
  it('qayta chaqirish yoqilgan (active) botni o\'chirmaydi; enable active=true qiladi', async () => {
    const { db, svc } = fake(); put(db);
    await svc.migrateSalesbots();
    expect((await svc.enableSalesbots(true)).updated).toBe(2);
    await svc.migrateSalesbots();
    expect(db.bots.every((b: any) => b.active === true)).toBe(true);
  });
  it('config bo\'lmasa 400', async () => {
    const { svc } = fake();
    await expect(svc.migrateSalesbots()).rejects.toThrow();
  });
});

describe('buildKitobSteps', () => {
  it('eslatma: pauza(until)→shart(bosqich)→xabar(URL webApp), aks holda stop', () => {
    const { steps, startId } = buildKitobSteps(KITOB_BOTS[0], config().zanjirlar[0], 'st_new', stats.media);
    const byId = new Map(steps.map((s) => [s.id, s]));
    const p = byId.get(startId!)!;
    expect(p).toMatchObject({ type: 'pause', unit: 'until', days: 1, hour: 10 });
    const c = byId.get(p.next)!;
    expect(c.branches[0].rules).toEqual([{ field: 'stage', op: 'eq', value: 'st_new' }]);
    expect(c.elseNext).toBe('stop1');
    const m = byId.get(c.branches[0].next)!;
    expect(m.buttons[0]).toMatchObject({ kind: 'url', label: 'Kitobni buyurtma qilish', url: 'https://www.umarmuradovich.uz/', webApp: true });
    expect(m.html).toBe(true);
    expect(steps.find((s) => s.id === 'stop1')!.type).toBe('stop');
  });
  it('mentorlik: bir kunda 2 xabar ketma-ket (pauzasiz), kun 3 → pauza days=2, keyboard tugma, media fileId', () => {
    const { steps } = buildKitobSteps(KITOB_BOTS[1], config().zanjirlar[1], 'st_paid', stats.media);
    const msgs = steps.filter((s) => s.type === 'message');
    expect(msgs).toHaveLength(3);
    expect(msgs[0].media).toMatchObject({ tur: 'video', fileId: 'VIDFILEID12345' });
    expect(msgs[0].buttons[0]).toMatchObject({ kind: 'keyboard', label: 'Bepul diagnostikaga yozilish' });
    expect(msgs[0].next).toBe(msgs[1].id);
    expect(msgs[1].media.tur).toBe('audio');
    expect(msgs[1].buttons).toEqual([]);
    const pauses = steps.filter((s) => s.type === 'pause');
    expect(pauses.map((p) => p.days)).toEqual([1, 2]);
    expect(steps.find((s) => s.type === 'condition')!.branches[0].rules).toEqual([{ field: 'tag', op: 'ne', value: 'Diagnostikaga yozildi' }]);
    // joylashuv: bir qatordagi qadamlar chapdan o'ngga
    const row0 = steps.filter((s) => s.y === steps[0].y).map((s) => s.x);
    expect(row0).toEqual([...row0].sort((a, b) => a - b));
    expect(steps[0].x).toBe(380);
    expect(steps.every((s) => s.x >= 380)).toBe(true);
    expect(steps.filter((s) => s.type === 'stop')).toHaveLength(2);
  });
  it('media file_id bo\'lmasa xato', () => {
    expect(() => buildKitobSteps(KITOB_BOTS[1], config().zanjirlar[1], 'k', [])).toThrow(/file_id/);
  });
});
