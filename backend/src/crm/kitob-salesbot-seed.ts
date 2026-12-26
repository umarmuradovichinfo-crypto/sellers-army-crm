// Kitob bot zanjirlarini (kitob_bot_config.zanjirlar) CRM Salesbot qadamlariga aylantirish — sof funksiya (testlanadi).
export const KITOB_PIPELINE = 'Kitob voronkasi';
export const DIAG_TAG = 'Diagnostikaga yozildi';
export const KITOB_URL = 'https://www.umarmuradovich.uz/';

export type KitobBotDef = { chainId: string; name: string; stageName: string; kind: 'stage' | 'tag' };
export const KITOB_BOTS: KitobBotDef[] = [
  { chainId: 'eslatma', name: 'Kitob olmaganlar: 3 kunlik eslatma', stageName: "Yangi lid: to'lamagan", kind: 'stage' },
  { chainId: 'mentorlik', name: 'Mentorlik: 7 kunlik zanjir', stageName: "To'landi: yuborishga tayyor", kind: 'tag' },
];

const COL_W = 340;
const ROW_H = 360;
const X0 = 380; // START pilyulasi (x=380) tagida
const Y0 = 190;
const STOP_DY = 170; // «Botni to'xtatish» — Shart kartasi tagida

/**
 * Har kun: Pauza(until) → Shart → Xabar(lar). Bir kunda bir nechta xabar — ketma-ket xabar qadamlari (pauzasiz).
 * Pauza kuni: birinchi guruh — 1; keyingilari — oldingi xabar kunidan farq (kamida 1), shunda kun raqami (1,3,7…) saqlanadi.
 */
export function buildKitobSteps(def: KitobBotDef, chain: any, stageKey: string, mediaList: any[]) {
  const steps: any[] = [];
  const mk = (type: string, col: number, row: number, extra: Record<string, unknown>) => {
    const s: any = { id: `s${steps.length + 1}`, type, x: X0 + col * COL_W, y: Y0 + row * ROW_H, ...extra };
    steps.push(s);
    return s;
  };
  const days = [...new Set<number>((chain.xabarlar as any[]).map((x) => x.kun))].sort((a, b) => a - b);
  const heads: any[] = [];
  let prevTail: any = null;
  let prevKun = 0;
  days.forEach((kun, row) => {
    const pause = mk('pause', 0, row, { unit: 'until', days: row === 0 ? 1 : Math.max(1, kun - prevKun), hour: chain.soat });
    const cond = mk('condition', 1, row, {
      branches: [{ id: `c${row + 1}`, rules: [def.kind === 'stage' ? { field: 'stage', op: 'eq', value: stageKey } : { field: 'tag', op: 'ne', value: DIAG_TAG }], next: null }],
      elseNext: `stop${row + 1}`,
    });
    pause.next = cond.id;
    steps.push({ id: `stop${row + 1}`, type: 'stop', x: X0 + COL_W, y: Y0 + row * ROW_H + STOP_DY });
    if (prevTail) prevTail.next = pause.id;
    heads.push(pause);
    let tail: any = null;
    let col = 2;
    for (const x of (chain.xabarlar as any[]).filter((m) => m.kun === kun)) {
      const step: any = { text: x.tur === 'video' ? '' : x.matn || '', html: true, buttons: [], wait: false, media: null };
      if (x.tur === 'video' || x.tur === 'audio' || x.tur === 'photo') {
        const m = mediaList.find((r) => r?.id === x.media);
        if (!m?.file_id) throw new Error(`${chain.nomi}: ${kun}-kun media «${x.media}» uchun file_id topilmadi (stats.media)`);
        step.media = { tur: x.tur, id: m.id, fileId: String(m.file_id), nom: m.nom || '', davomiylik: Number(m.davomiylik) || 0 };
      }
      if (x.tugma !== false && chain.tugma) {
        step.buttons = def.kind === 'stage'
          ? [{ id: `b${steps.length + 1}`, label: 'Kitobni buyurtma qilish', kind: 'url', url: KITOB_URL, webApp: true, next: null }]
          : [{ id: `b${steps.length + 1}`, label: String(chain.tugma), kind: 'keyboard', next: null }];
      }
      const msg = mk('message', col++, row, step);
      if (!tail) cond.branches[0].next = msg.id; else tail.next = msg.id;
      tail = msg;
    }
    prevTail = tail;
    prevKun = kun;
  });
  return { steps, startId: heads[0]?.id || null };
}
