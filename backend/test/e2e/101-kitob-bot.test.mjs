// Tashqi Telegram bot (kitob) zanjirlari: sozlama + statistika (AppSetting) — CRM'dagi Salesbot sahifasida ko'rinadi/tahrirlanadi.
import { describe, test, before } from 'node:test';
import assert from 'node:assert/strict';
import { req, ok, admin, userWithRole } from './lib.mjs';

let tok;
const seed = () => ({
  zanjirlar: [{
    id: 'mentorlik', nomi: 'Mentorlik: 7 kunlik zanjir', trigger: "Kitob to'langanda", faol: true, soat: 10, tugma: 'Bepul diagnostikaga yozilish',
    xabarlar: [{ kun: 1, matn: 'Salom' }, { kun: 3, matn: 'Uchinchi kun' }],
  }],
  ariza: { faol: true, kirish: 'Kirish', savollar: [{ k: 'ism', q: 'Ism va familiyangiz?' }, { k: 'tel', q: 'Telefon?', tel: true }], tasdiq: 'Rahmat' },
});

describe('Kitob bot zanjirlari', () => {
  before(async () => { tok = await admin(); });

  test('bo`sh holat: hammasi null', async () => {
    const r = await ok('GET', '/crm/kitob-bot', undefined, tok);
    assert.deepEqual(r, { config: null, stats: null, configUpdatedAt: null, statsUpdatedAt: null });
  });

  test('ifEmpty=1: birinchisi saqlaydi, ikkinchisi ustiga yozmaydi', async () => {
    const a = await ok('PUT', '/crm/kitob-bot/config?ifEmpty=1', seed(), tok);
    assert.equal(a.config.zanjirlar[0].id, 'mentorlik');
    assert.ok(a.configUpdatedAt);
    const other = seed(); other.zanjirlar[0].nomi = 'Boshqa';
    const b = await ok('PUT', '/crm/kitob-bot/config?ifEmpty=1', other, tok);
    assert.equal(b.config.zanjirlar[0].nomi, 'Mentorlik: 7 kunlik zanjir');
    const g = await ok('GET', '/crm/kitob-bot', undefined, tok);
    assert.equal(g.config.zanjirlar[0].nomi, 'Mentorlik: 7 kunlik zanjir');
  });

  test('config saqlash: tozalash, kun bo`yicha tartiblash, noma`lum kalitlar tashlanadi', async () => {
    const c = seed();
    c.zanjirlar[0].nomi = '  Yangi nom  ';
    c.zanjirlar[0].xabarlar = [{ kun: 5, matn: ' besh ', x: 1 }, { kun: 1, matn: 'bir' }, { kun: 2, matn: 'ikki' }];
    c.zanjirlar[0].boshqa = 'x'; c.foo = 1;
    c.ariza.savollar[0].opts = ['a', ' b ', ''];
    const r = await ok('PUT', '/crm/kitob-bot/config', c, tok);
    const z = r.config.zanjirlar[0];
    assert.equal(z.nomi, 'Yangi nom');
    assert.deepEqual(z.xabarlar.map(({ kun, matn }) => ({ kun, matn })), [{ kun: 1, matn: 'bir' }, { kun: 2, matn: 'ikki' }, { kun: 5, matn: 'besh' }]);
    assert.ok(z.xabarlar.every((m) => m.x === undefined && m.tur === 'matn' && m.tugma === true), 'noma`lum kalit tashlanadi, standart tur/tugma qo`yiladi');
    assert.equal(z.boshqa, undefined);
    assert.equal(r.config.foo, undefined);
    assert.deepEqual(r.config.ariza.savollar[0].opts, ['a', 'b']);
    assert.equal(r.config.ariza.savollar[1].tel, true);
    const g = await ok('GET', '/crm/kitob-bot', undefined, tok);
    assert.deepEqual(g.config, r.config);
  });

  test('tekshiruvlar: 3500+ matn, takroriy id, noto`g`ri soat, obyekt emas', async () => {
    const long = seed(); long.zanjirlar[0].xabarlar[0].matn = 'x'.repeat(3501);
    const r1 = await req('PUT', '/crm/kitob-bot/config', long, tok);
    assert.equal(r1.status, 400);
    const ok3500 = seed(); ok3500.zanjirlar[0].xabarlar[0].matn = 'x'.repeat(3500);
    await ok('PUT', '/crm/kitob-bot/config', ok3500, tok);
    const dup = seed(); dup.zanjirlar.push({ ...seed().zanjirlar[0] });
    assert.equal((await req('PUT', '/crm/kitob-bot/config', dup, tok)).status, 400);
    const hr = seed(); hr.zanjirlar[0].soat = 24;
    assert.equal((await req('PUT', '/crm/kitob-bot/config', hr, tok)).status, 400);
    const badId = seed(); badId.zanjirlar[0].id = 'Katta Harf';
    assert.equal((await req('PUT', '/crm/kitob-bot/config', badId, tok)).status, 400);
    assert.equal((await req('PUT', '/crm/kitob-bot/config', [1], tok)).status, 400);
    assert.equal((await req('PUT', '/crm/kitob-bot/stats', [1], tok)).status, 400);
    assert.equal((await req('PUT', '/crm/kitob-bot/stats', { x: 'y'.repeat(51_000) }, tok)).status, 400);
  });

  test('stats: saqlash va o`qish', async () => {
    const stats = { zanjirlar: { mentorlik: { jami: 10, faol: 4, tugadi: 3, ariza: 2, bloklagan: 1, qadamlar: { 1: 10, 2: 8 } } }, ariza: { jami: 5, bugun: 1, oxirgi: [{ ism: 'Ali', vaqt: '2026-12-26T10:00:00Z' }] }, yangilandi: '2026-12-26T10:00:00Z' };
    const r = await ok('PUT', '/crm/kitob-bot/stats', stats, tok);
    assert.ok(r.statsUpdatedAt);
    const g = await ok('GET', '/crm/kitob-bot', undefined, tok);
    assert.deepEqual(g.stats, stats);
    assert.ok(g.statsUpdatedAt);
  });

  test('ruxsat: sotuvchi ko`ra oladi, yoza olmaydi; tokensiz 401', async () => {
    const u = await userWithRole('sotuvchi');
    assert.equal((await req('GET', '/crm/kitob-bot', undefined, u.token)).status, 200);
    assert.equal((await req('PUT', '/crm/kitob-bot/config', seed(), u.token)).status, 403);
    assert.equal((await req('PUT', '/crm/kitob-bot/stats', {}, u.token)).status, 403);
    assert.equal((await req('GET', '/crm/kitob-bot')).status, 401);
    assert.equal((await req('PUT', '/crm/kitob-bot/stats', {})).status, 401);
  });
});
