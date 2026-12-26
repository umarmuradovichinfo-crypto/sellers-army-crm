// Unit-ekonomika: jonli raqamlar (Kitob voronkasi + Mentorlik) + qo'lda kiritiladigan xarajatlar → P&L / KPI.
import { describe, test, before } from 'node:test';
import assert from 'node:assert/strict';
import { req, ok, admin, userWithRole } from './lib.mjs';

const DAY = 86_400_000;
const d10 = (ms) => new Date(ms + 5 * 3_600_000).toISOString().slice(0, 10);
// 30 kunlik davr (bugun o'rtada) — doimiy xarajatlar aniq 1 oylik
const FROM = d10(Date.now() - 15 * DAY), TO = d10(Date.now() + 14 * DAY);
const Q = `?from=${FROM}&to=${TO}`;

let tok;
const near = (a, b, eps = 0.01) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);

describe('Unit-ekonomika', () => {
  before(async () => {
    tok = await admin();
    const mk = async (name, stages) => {
      const p = (await ok('POST', '/crm/pipelines', { name, stages }, tok)).pipeline;
      const all = (await ok('GET', '/crm/stages', undefined, tok)).stages.filter((s) => s.pipelineId === p.id);
      return { p, key: (n) => all.find((s) => s.name === n).key };
    };
    const book = await mk('Kitob voronkasi', [
      { name: "Yangi lid: to'lamagan", kind: 'open' }, { name: "To'landi: yuborishga tayyor", kind: 'open' }, { name: 'Yuborildi', kind: 'open' },
      { name: 'Yetkazildi', kind: 'won' }, { name: 'Bekor qilindi', kind: 'lost' },
    ]);
    const mentor = await mk('Mentorlik: diagnostika', [
      { name: 'Yangi ariza', kind: 'open' }, { name: 'Diagnostika belgilandi', kind: 'open' }, { name: 'Diagnostika o\'tkazildi', kind: 'open' },
      { name: 'Mentorlikka yozildi', kind: 'won' }, { name: 'Rad etdi', kind: 'lost' },
    ]);
    const KITOB = { name: '30 kunda mijoz kitobi', price: 100000, qty: 1 };
    const lead = (pipe, name, stage, items, value) => ok('POST', '/crm/leads', { name, pipelineId: pipe.p.id, stage: pipe.key(stage), ...(items ? { items } : { value }) }, tok);
    await lead(book, 'Bot: tashrif', "Yangi lid: to'lamagan", null, 0);
    await lead(book, 'Mijoz 1', "To'landi: yuborishga tayyor", [KITOB, { name: 'Mashq daftari', price: 50000, qty: 1 }]);
    await lead(book, 'Mijoz 2', 'Yuborildi', [KITOB, { name: 'Sotuvchilar uchun kodeks', price: 400000, qty: 1 }, { name: "Kurs bo'lib to'lash", price: 300000, qty: 1 }]);
    await lead(book, 'Mijoz 3', 'Yetkazildi', [KITOB]);
    await lead(book, 'Mijoz 4', 'Bekor qilindi', [KITOB]);
    await lead(book, 'Mijoz 5', "Yangi lid: to'lamagan", [KITOB]);
    await lead(mentor, 'Ariza 1', 'Yangi ariza', null, 0);
    await lead(mentor, 'Ariza 2', 'Yangi ariza', null, 0);
    await lead(mentor, 'Ariza 3', "Diagnostika o'tkazildi", null, 0);
    await lead(mentor, 'Ariza 4', 'Mentorlikka yozildi', null, 2000000);
  });

  test('jonli raqamlar: lid/to`lov/mahsulotlar/mentorlik', async () => {
    const { live } = await ok('GET', `/crm/unit-economics${Q}`, undefined, tok);
    assert.equal(live.botVisitors, 1);
    assert.equal(live.leads, 5);
    assert.equal(live.paid, 3);
    assert.equal(live.cancelled, 1);
    assert.equal(live.revenueTotal, 1050000);
    assert.deepEqual(live.products.kitob, { count: 3, revenue: 300000 });
    assert.deepEqual(live.products.bump, { count: 1, revenue: 50000 });
    assert.deepEqual(live.products.oto1, { count: 1, revenue: 400000 });
    assert.deepEqual(live.products.oto2, { count: 0, revenue: 0 });
    assert.deepEqual(live.products.oto3, { count: 1, revenue: 300000 });
    assert.equal(live.mentorlik.won, 1);
    assert.equal(live.mentorlik.revenue, 2000000);
    assert.deepEqual(live.mentorlik.stages.map((s) => s.count), [2, 0, 1, 1, 0]);
    assert.equal(live.days, 30);
  });

  test('hisob (standart kirishlar): P&L va KPI', async () => {
    const { calc: c, inputs } = await ok('GET', `/crm/unit-economics${Q}`, undefined, tok);
    assert.equal(inputs.usdRate, 12186.46);
    assert.equal(c.tushum.jami, 3050000);
    assert.equal(c.sofTushum, 3050000);
    assert.equal(c.tannarx.mahsulot, 200000);
    assert.equal(c.tannarx.pochta, 2 * 23300 + 32300);
    assert.equal(c.tannarx.qadoq, 4500);
    assert.equal(c.tannarx.komissiya, 61000);
    assert.equal(c.yalpiFoyda, 3050000 - 344400);
    assert.deepEqual(c.fixed.map((f) => f.summa), [243729, 1218646, 2083, 0]);
    assert.equal(c.soliq, 152500);
    assert.equal(c.sofFoyda, 2705600 - 1464458 - 152500);
    near(c.kpi.conversion, 0.6);
    near(c.kpi.take.bump, 1 / 3);
    near(c.kpi.xaridordanQoladi, 2705600 / 3);
    near(c.kpi.zararsizLidNarxi, (2705600 / 3) * 0.6);
    near(c.kpi.diagnostikaMentorlik, 0.5);
    assert.equal(c.kpi.cac, 0);
    assert.equal(c.kpi.romi, null, 'reklama 0 bo`lsa ROMI yo`q');
  });

  test('kirishlarni saqlash: reklama CAC/ROMI ga ta`sir qiladi; noto`g`ri qiymatlar tozalanadi', async () => {
    const r = await ok('PUT', '/crm/unit-economics/inputs', { reklama: 1000000, soliqPct: -5, refunds: { count: 1, amount: 50000 }, fixed: [{ nomi: 'Test', summa: 30000, valyuta: "so'm", davr: 'oy' }], match: { oto1: 'kodeks, mini kurs' } }, tok);
    assert.equal(r.inputs.reklama, 1000000);
    assert.equal(r.inputs.soliqPct, 5, 'manfiy foiz — standartga qaytadi');
    assert.deepEqual(r.inputs.match.oto1, ['kodeks', 'mini kurs']);
    const { calc: c, inputs } = await ok('GET', `/crm/unit-economics${Q}`, undefined, tok);
    assert.equal(inputs.reklama, 1000000);
    assert.equal(c.refunds, 50000);
    assert.equal(c.sofTushum, 3000000);
    assert.equal(c.fixedTotal, 30000);
    near(c.kpi.cac, 1000000 / 3);
    near(c.kpi.cpl, 200000);
    near(c.kpi.romi, c.sofFoyda / 1000000);
  });

  test('ruxsat va tekshiruvlar', async () => {
    const u = await userWithRole('sotuvchi');
    const g = await req('GET', `/crm/unit-economics${Q}`, undefined, u.token);
    assert.equal(g.status, 200, 'ko`rish (crm.view) mumkin');
    const p = await req('PUT', '/crm/unit-economics/inputs', { reklama: 1 }, u.token);
    assert.equal(p.status, 403, 'saqlash faqat crm.settings');
    assert.equal((await req('PUT', '/crm/unit-economics/inputs', { reklama: 1 })).status, 401);
    assert.equal((await req('GET', '/crm/unit-economics?from=2026-13-40', undefined, tok)).status, 400);
    assert.equal((await req('GET', `/crm/unit-economics?from=${TO}&to=${FROM}`, undefined, tok)).status, 400);
    assert.equal((await req('PUT', '/crm/unit-economics/inputs', [1, 2], tok)).status, 400);
    assert.equal((await req('GET', '/crm/unit-economics')).status, 401);
  });

  test('standart davr (joriy oy) ishlaydi', async () => {
    const r = await ok('GET', '/crm/unit-economics', undefined, tok);
    assert.ok(r.live.days >= 28 && r.live.days <= 31);
  });
});
