import { Body, Controller, Get, Put, Query } from '@nestjs/common';

import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { UnitEconomicsService } from './unit-economics.service';

@Controller('crm/unit-economics')
@RequirePermissions('crm.view')
export class UnitEconomicsController {
  constructor(private readonly s: UnitEconomicsService) {}

  @Get() get(@Query('from') from?: string, @Query('to') to?: string) { return this.s.get(from, to); }
  @Put('inputs') @RequirePermissions('crm.settings') saveInputs(@Body() dto: any) { return this.s.saveInputs(dto); }
}
