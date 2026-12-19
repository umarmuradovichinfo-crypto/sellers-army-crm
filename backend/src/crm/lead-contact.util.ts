import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { LeaderService } from '../common/leader.service';

// amoCRM: bitimdagi telefon/email kontakt kartochkasida turadi. Kontaktsiz bitimga (forma, Lead Ads, import,
// eski ma'lumotlar) telefon yoki email bo'lsa — kontakt yaratib asosiy kontakt sifatida bog'laymiz.
// Idempotent: kontakt (asosiy yoki qo'shimcha) allaqachon bo'lsa hech narsa qilmaydi.
export async function ensureLeadContact(
  prisma: PrismaService,
  lead: { id: string; name: string; phone?: string | null; email?: string | null; companyId?: string | null; contactId?: string | null; createdById?: string | null; assigneeId?: string | null },
): Promise<string | null> {
  if (lead.contactId) return lead.contactId;
  const phone = lead.phone?.trim() || null;
  const email = lead.email?.trim() || null;
  if (!phone && !email) return null;
  if (await prisma.leadContact.findFirst({ where: { leadId: lead.id }, select: { leadId: true } })) return null;
  const contact = await prisma.contact.create({
    data: {
      name: (lead.name || phone || email || '').slice(0, 200), phone, email, companyId: lead.companyId || null, createdById: lead.createdById || null,
      // amoCRM: kontakt mas'uli — bitim mas'uli
      customJson: JSON.stringify(lead.assigneeId ? { _assigneeId: lead.assigneeId } : {}),
    },
  });
  // poyga: boshqa so'rov ulgurib bog'lagan bo'lsa — o'zimiznikini qo'ymaymiz
  const r = await prisma.lead.updateMany({ where: { id: lead.id, contactId: null }, data: { contactId: contact.id } });
  if (!r.count) { await prisma.contact.delete({ where: { id: contact.id } }).catch(() => undefined); return null; }
  return contact.id;
}

// Ishga tushishda bir marta: eski kontaktsiz bitimlar (telefon/email bor) — kontakt yaratiladi, ro'yxatdagi
// «Основной контакт» ustuni va kontaktlar bo'limi to'ladi. Faqat rahbar nusxada, partiyalab.
@Injectable()
export class LeadContactBackfill implements OnModuleInit {
  private readonly logger = new Logger('LeadContactBackfill');
  constructor(private readonly prisma: PrismaService, private readonly leader: LeaderService) {}

  onModuleInit() {
    setTimeout(() => this.leader.guard(() => this.run()).catch(() => {}), 20_000);
  }

  async run() {
    let done = 0;
    let cursor: string | undefined;
    for (;;) {
      const leads = await this.prisma.lead.findMany({
        where: { contactId: null, OR: [{ phone: { not: null } }, { email: { not: null } }] },
        select: { id: true, name: true, phone: true, email: true, companyId: true, contactId: true, createdById: true, assigneeId: true },
        orderBy: { id: 'asc' }, take: 200, ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      });
      if (!leads.length) break;
      for (const l of leads) if (await ensureLeadContact(this.prisma, l)) done++;
      cursor = leads[leads.length - 1].id;
    }
    if (done) this.logger.log(`Kontaktsiz bitimlarga kontakt yaratildi: ${done}`);
    return done;
  }
}
