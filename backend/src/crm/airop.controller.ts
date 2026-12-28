import { Controller, Get, Query } from '@nestjs/common';

import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { PrismaService } from '../prisma/prisma.service';

/**
 * AiROP (alohida ROP-tahlil platformasi, egasining Mac'ida) uchun to'liq sinxron eksport.
 * `since` (ISO) dan keyin o'zgargan yozuvlar + barcha lid ID lari (o'chirilganlarni aniqlash uchun). Faqat o'qish.
 * Yozish (vazifa, izoh, bosqich, mas'ul) mavjud endpointlar orqali.
 */
@Controller('crm/airop')
@RequirePermissions('crm.settings')
export class AiropController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('export')
  async export(@Query('since') sinceQ?: string) {
    const now = new Date();
    const since = sinceQ && !isNaN(Date.parse(sinceQ)) ? new Date(sinceQ) : new Date(0);
    const p = this.prisma as any;
    const [pipelines, stages, users, leads, allLeads] = await Promise.all([
      p.crmPipeline.findMany({ orderBy: { order: 'asc' } }),
      p.crmStage.findMany({ orderBy: { order: 'asc' } }),
      p.user.findMany({ select: { id: true, name: true, isActive: true, extension: true, role: { select: { name: true } } } }),
      p.lead.findMany({
        where: { OR: [{ updatedAt: { gte: since } }, { lastActivityAt: { gte: since } }, { createdAt: { gte: since } }] },
        select: {
          id: true, name: true, phone: true, source: true, value: true, pipelineId: true, stage: true, assigneeId: true,
          tagsJson: true, customJson: true, unsorted: true, contactId: true, companyId: true, lostReason: true,
          wonAt: true, lostAt: true, lastActivityAt: true, createdById: true, createdAt: true, updatedAt: true, nextTask: true,
        },
      }),
      p.lead.findMany({ select: { id: true } }),
    ]);
    const changedIds = leads.map((l: any) => l.id);
    const [activities, tasks, messages, calls] = await Promise.all([
      p.activity.findMany({ where: { createdAt: { gte: since }, leadId: { not: null } }, orderBy: { createdAt: 'asc' } }),
      p.leadTask.findMany({
        where: { OR: [{ createdAt: { gte: since } }, { doneAt: { gte: since } }, { leadId: { in: changedIds } }] },
      }),
      p.message.findMany({
        where: { createdAt: { gte: since } }, orderBy: { createdAt: 'asc' },
        select: { id: true, leadId: true, channel: true, direction: true, text: true, senderName: true, kind: true, status: true, convNo: true, createdAt: true },
      }),
      p.callLog.findMany({
        where: { startedAt: { gte: since } },
        include: { ai: { select: { status: true, transcript: true, analysisJson: true } } },
      }),
    ]);
    return {
      now: now.toISOString(), since: since.toISOString(),
      pipelines, stages,
      users: users.map((u: any) => ({ id: u.id, name: u.name, isActive: u.isActive, extension: u.extension, role: u.role?.name || null })),
      leads, leadIds: allLeads.map((l: any) => l.id),
      activities, tasks, messages, calls,
    };
  }
}
