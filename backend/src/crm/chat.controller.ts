import { RightsService } from '../common/rights/rights.service';
import { BadRequestException, Body, Controller, Get, Query, Headers, Param, Post, Put, Res } from '@nestjs/common';
import type { Response } from 'express';

import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { ChatService } from './chat.service';

// Ommaviy — Telegram webhook (login'siz)
@Controller('telegram')
export class TelegramWebhookController {
  constructor(private readonly chat: ChatService) {}

  @Public()
  @Post('webhook')
  webhook(@Body() body: any, @Headers('x-telegram-bot-api-secret-token') secret?: string) {
    return this.chat.handleTelegramUpdate(body, secret);
  }
}

// amoCRM «Сокращать ссылки»: mijoz bosgan qisqa havola (login'siz) → asl manzilga 302
@Controller('l')
export class ShortLinkController {
  constructor(private readonly chat: ChatService) {}

  @Public()
  @Get(':code')
  async open(@Param('code') code: string, @Res() res: Response, @Headers('user-agent') ua?: string) {
    const url = /^[\w-]{4,20}$/.test(code) ? await this.chat.openShortLink(code, ua) : null;
    if (!url) return res.status(404).send('Havola topilmadi');
    return res.redirect(302, url);
  }
}

// CRM ichidagi suhbatlar
@Controller('crm')
@RequirePermissions('crm.view')
export class ChatController {
  constructor(private readonly chat: ChatService, private readonly rights: RightsService) {}

  @Get('chat-status') status() { return this.chat.enabled(); }
  @Get('conversations') conversations(@Query() q: Record<string, string>, @CurrentUser('id') userId?: string) { return this.chat.listConversations(q, userId); }
  @Post('conversations/:leadId/:action') async conversation(@Param('leadId') leadId: string, @Param('action') action: string, @CurrentUser() user: AuthUser) {
    await this.rights.assertLead(user, leadId, action === 'fav' ? 'view' : 'edit');
    if (!['close', 'reopen', 'fav'].includes(action)) throw new BadRequestException({ error: 'BAD_ACTION', message: 'Noto`g`ri amal' });
    return this.chat.setConversation(leadId, action as 'close' | 'reopen' | 'fav', user);
  }
  @Get('chat-settings') chatSettings() { return this.chat.getChatSettings(); }
  @Put('chat-settings') @RequirePermissions('settings.roles.manage') saveChatSettings(@Body() body: any) { return this.chat.saveChatSettings(body); }
  // «Обращения»: avtomatik yopishni hozir ishga tushirish (administrator)
  @Post('chat-settings/auto-close-run') @RequirePermissions('settings.roles.manage') autoClose() { return this.chat.autoCloseTick().then((closed) => ({ closed })); }
  @Get('nps') nps(@CurrentUser('id') userId?: string) { return this.chat.npsStats(userId); }
  @Get('chat-stats') chatStats(@Query('from') from?: string, @Query('to') to?: string) { return this.chat.chatStats({ from, to }); }
  @Get('leads/:id/messages') async messages(@Param('id') id: string, @CurrentUser() user: AuthUser) { await this.rights.assertLead(user, id, 'view'); return this.chat.listMessages(id, user.id); }
  @Post('leads/:id/messages') async send(@Param('id') id: string, @Body() body: { text: string }, @CurrentUser() user: AuthUser) { await this.rights.assertLead(user, id, 'edit'); return this.chat.sendMessage(id, body?.text, user); }
  // Tashqi bot (masalan kitob sayti boti) o'z yozishmasini CRM chat lentasiga yozadi: kiruvchi (mijoz) va chiquvchi (bot) xabarlar.
  // Bot long polling bilan ishlaydi; CRM shu bot tokeni bilan faqat javob yuboradi (TELEGRAM_EXTERNAL_POLLER=1).
  @Post('leads/:id/messages/external') async external(@Param('id') id: string, @Body() body: any, @CurrentUser() user: AuthUser) { await this.rights.assertLead(user, id, 'edit'); return this.chat.logExternal(id, body || {}); }
  @Post('telegram-webhook-setup') @RequirePermissions('crm.settings') setup(@Body() body: { url: string }) { return this.chat.setupWebhook(body?.url); }
}
