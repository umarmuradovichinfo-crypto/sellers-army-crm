jest.mock('../prisma/prisma.service', () => ({ PrismaService: class {} }));
import { KitobBotService } from './kitob-bot.service';

const svc = new KitobBotService({} as any);
const ariza = { faol: true, kirish: '', savollar: [{ k: 'ism', q: 'Ismingiz?' }], tasdiq: '' };
const cfg = (xabarlar: any[]) => ({
  zanjirlar: [{ id: 'eslatma', nomi: 'Test', trigger: '', faol: true, soat: 10, tugma: 'Tugma', xabarlar }],
  ariza,
});
const out = (xabarlar: any[]) => svc.sanitize(cfg(xabarlar)).zanjirlar[0].xabarlar;

describe('KitobBotService.sanitize xabarlar', () => {
  it('eski xabar (tur yo\'q) matn va tugma=true bo\'ladi', () => {
    expect(out([{ kun: 1, matn: 'Salom' }])).toEqual([{ kun: 1, tur: 'matn', matn: 'Salom', media: null, tugma: true }]);
  });
  it('video matnni tozalaydi, audio caption saqlaydi', () => {
    const r = out([{ kun: 1, tur: 'video', matn: 'x', media: 'mabc12', tugma: false }, { kun: 1, tur: 'audio', matn: 'cap', media: 'mabc34' }]);
    expect(r[0]).toEqual({ kun: 1, tur: 'video', matn: '', media: 'mabc12', tugma: false });
    expect(r[1]).toEqual({ kun: 1, tur: 'audio', matn: 'cap', media: 'mabc34', tugma: true });
  });
  it('bir kun takrorlansa tartib barqaror', () => {
    const r = out([{ kun: 2, matn: 'b' }, { kun: 1, matn: 'a1' }, { kun: 1, matn: 'a2' }]);
    expect(r.map((x: any) => x.matn)).toEqual(['a1', 'a2', 'b']);
  });
  it('xatolar', () => {
    expect(() => out([{ kun: 1, tur: 'video' }])).toThrow();
    expect(() => out([{ kun: 1, tur: 'video', media: 'XX' }])).toThrow();
    expect(() => out([{ kun: 1, tur: 'audio', media: 'mabc12', matn: 'a'.repeat(1001) }])).toThrow();
    expect(() => out([{ kun: 1, tur: 'gif', matn: 'a' }])).toThrow();
    expect(() => out([{ kun: 1, matn: '' }])).toThrow();
  });
});
