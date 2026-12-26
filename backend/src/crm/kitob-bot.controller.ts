import { Body, Controller, Get, Put, Query } from '@nestjs/common';

import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { KitobBotService } from './kitob-bot.service';

@Controller('crm/kitob-bot')
@RequirePermissions('crm.view')
export class KitobBotController {
  constructor(private readonly s: KitobBotService) {}

  @Get() get() { return this.s.get(); }
  @Put('config') @RequirePermissions('crm.settings') saveConfig(@Body() dto: any, @Query('ifEmpty') ifEmpty?: string) { return this.s.saveConfig(dto, ifEmpty === '1' || ifEmpty === 'true'); }
  @Put('stats') @RequirePermissions('crm.settings') saveStats(@Body() dto: any) { return this.s.saveStats(dto); }
}
