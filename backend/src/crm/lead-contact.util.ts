import type { PrismaService } from '../prisma/prisma.service';

// amoCRM: bitimdagi telefon/email kontakt kartochkasida turadi. Kontaktsiz bitimga (forma, Lead Ads, import,
// eski ma'lumotlar) telefon yoki email bo'lsa — kontakt yaratib asosiy kontakt sifatida bog'laymiz.
// Idempotent: kontakt (asosiy yoki qo'shimcha) allaqachon bo'lsa hech narsa qilmaydi.
export async function ensureLeadContact(
  prisma: PrismaService,
  lead: { id: string; name: string; phone?: string | null; email?: string | null; companyId?: string | null; contactId?: string | null; createdById?: string | null },
): Promise<string | null> {
  if (lead.contactId) return lead.contactId;
  const phone = lead.phone?.trim() || null;
  const email = lead.email?.trim() || null;
  if (!phone && !email) return null;
  if (await prisma.leadContact.findFirst({ where: { leadId: lead.id }, select: { leadId: true } })) return null;
  const contact = await prisma.contact.create({
    data: { name: (lead.name || phone || email || '').slice(0, 200), phone, email, companyId: lead.companyId || null, createdById: lead.createdById || null },
  });
  // poyga: boshqa so'rov ulgurib bog'lagan bo'lsa — o'zimiznikini qo'ymaymiz
  const r = await prisma.lead.updateMany({ where: { id: lead.id, contactId: null }, data: { contactId: contact.id } });
  if (!r.count) { await prisma.contact.delete({ where: { id: contact.id } }).catch(() => undefined); return null; }
  return contact.id;
}
