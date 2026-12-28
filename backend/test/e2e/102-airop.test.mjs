// AI ROP integratsiyasi: API kalit (Sozlamalar → Market → AI ROP), X-Api-Key bilan to'liq eksport va yozish, kalitni o'chirish.
import { describe, test, before } from 'node:test';
import assert from 'node:assert/strict';
import { req, ok, admin, userWithRole } from './lib.mjs';

let T;
const K = (key) => ({ headers: { 'X-Api-Key': key } });
before(async () => { T = await admin(); });

describe('AI ROP: API kalit va eksport', () => {
  test('kalit yaratiladi, eksport va yozish ishlaydi, o\'chirilgach 401', async () => {
    const created = await ok('POST', '/settings/api-keys', { name: 'AI ROP' }, T);
    assert.match(created.key, /^kvk_/);
    const list = await ok('GET', '/settings/api-keys', undefined, T, 200);
    assert.ok(list.some((k) => k.id === created.id && !('hash' in k)), 'ro`yxatda xesh ko`rinmasligi kerak');

    const lead = await ok('POST', '/crm/leads', { name: 'AiROP sinov lid', phone: '+998901112233', value: 150000 }, T);
    const leadId = lead.lead?.id || lead.id;
    const ex = await req('GET', '/crm/airop/export', undefined, null, K(created.key));
    assert.equal(ex.status, 200, JSON.stringify(ex.data).slice(0, 300));
    for (const k of ['pipelines', 'stages', 'users', 'leads', 'leadIds', 'activities', 'tasks', 'messages', 'calls']) assert.ok(Array.isArray(ex.data[k]), k);
    assert.ok(ex.data.leads.some((l) => l.id === leadId));
    const later = await req('GET', `/crm/airop/export?since=${encodeURIComponent(ex.data.now)}`, undefined, null, K(created.key));
    assert.ok(!later.data.leads.some((l) => l.id === leadId), 'inkremental eksportda eski lid bo`lmasligi kerak');
    assert.ok(later.data.leadIds.includes(leadId));

    const due = new Date(Date.now() + 3600_000).toISOString();
    const t = await req('POST', `/crm/leads/${leadId}/tasks`, { title: '[AI-ROP] sinov', type: 'call', dueDate: due }, null, K(created.key));
    assert.ok([200, 201].includes(t.status), JSON.stringify(t.data).slice(0, 300));

    const bad = await req('GET', '/crm/airop/export', undefined, null, K('kvk_notogri'));
    assert.equal(bad.status, 401);
    await ok('DELETE', `/settings/api-keys/${created.id}`, undefined, T, 200);
    await new Promise((r) => setTimeout(r, 50));
    const gone = await req('GET', '/crm/airop/export', undefined, null, K(created.key));
    assert.equal(gone.status, 401);
  });

  test('menejer API kalit yarata olmaydi', async () => {
    const m = await userWithRole('sotuvchi');
    const r = await req('POST', '/settings/api-keys', { name: 'x' }, m.token);
    assert.equal(r.status, 403);
  });
});
