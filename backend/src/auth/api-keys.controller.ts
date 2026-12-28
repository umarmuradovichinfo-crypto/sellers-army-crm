import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, HttpCode, Param, Post } from '@nestjs/common';

import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { Public } from '../common/decorators/public.decorator';
import { ApiKeysService } from './api-keys.service';

/** AiROP faqat shu kompyuterda ishlaydi: qaytish manzili faqat lokal xost bo'lishi mumkin. */
const AIROP_RETURN = /^http:\/\/(127\.0\.0\.1|localhost):(\d{2,5})\/kvant\/qaytish$/;
const STATE = /^[A-Za-z0-9_-]{16,128}$/;

@Controller('settings/api-keys')
@RequirePermissions('settings.roles.manage')
export class ApiKeysController {
  constructor(private readonly s: ApiKeysService) {}
  @Get() list() { return this.s.list(); }
  @Post() create(@Body() b: { name?: string }, @CurrentUser('id') uid: string) { return this.s.create(b?.name || 'AI ROP', uid); }

  /** CRM -> AiROP bir bosishda ulash: kalitning o'zi brauzerga chiqmaydi, faqat bir martalik kod. */
  @Post('airop-code')
  async airopCode(@Body() b: { state?: string; ret?: string }, @CurrentUser('id') uid: string) {
    const ret = String(b?.ret || ''), state = String(b?.state || '');
    if (!AIROP_RETURN.test(ret)) throw new BadRequestException("AI ROP manzili noto'g'ri (faqat shu kompyuterdagi AI ROP)");
    if (!STATE.test(state)) throw new BadRequestException("state noto'g'ri");
    const code = await this.s.aiRopCode(uid);
    return { redirect: ret + '?code=' + encodeURIComponent(code) + '&state=' + encodeURIComponent(state) };
  }

  @Delete(':id') revoke(@Param('id') id: string) { return this.s.revoke(id); }
}

/** AiROP serveri (brauzer emas) bir martalik kodni kalitga almashtiradi. */
@Controller('auth/airop')
export class AiropExchangeController {
  constructor(private readonly s: ApiKeysService) {}
  @Public()
  @Post('exchange')
  @HttpCode(200)
  async exchange(@Body() b: { code?: string }) {
    const key = await this.s.aiRopExchange(String(b?.code || ''));
    if (!key) throw new ForbiddenException("Kod yaroqsiz yoki muddati o'tgan");
    return { key };
  }
}
