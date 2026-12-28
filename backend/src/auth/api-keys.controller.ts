import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';

import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { ApiKeysService } from './api-keys.service';

@Controller('settings/api-keys')
@RequirePermissions('settings.roles.manage')
export class ApiKeysController {
  constructor(private readonly s: ApiKeysService) {}
  @Get() list() { return this.s.list(); }
  @Post() create(@Body() b: { name?: string }, @CurrentUser('id') uid: string) { return this.s.create(b?.name || 'AI ROP', uid); }
  @Delete(':id') revoke(@Param('id') id: string) { return this.s.revoke(id); }
}
