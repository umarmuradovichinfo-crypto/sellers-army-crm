import { ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ModuleRef, Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';

import { ApiKeysService } from '../../auth/api-keys.service';
import { AuthService } from '../../auth/auth.service';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector, private readonly moduleRef: ModuleRef) {
    super();
  }

  async canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;
    // Integratsiya kaliti (Sozlamalar → API kalitlar): X-Api-Key sarlavhasi bilan, kalit egasi huquqlarida
    const req = context.switchToHttp().getRequest<{ headers?: Record<string, unknown>; user?: unknown }>();
    const apiKey = req?.headers?.['x-api-key'];
    if (typeof apiKey === 'string' && apiKey) {
      const keys = this.moduleRef.get(ApiKeysService, { strict: false });
      const auth = this.moduleRef.get(AuthService, { strict: false });
      const userId = await keys.resolve(apiKey);
      const ctx = userId ? await auth.buildUserContext(userId) : null;
      if (!ctx) throw new UnauthorizedException({ error: 'INVALID_API_KEY', message: "API kalit noto'g'ri" });
      req.user = ctx;
      return true;
    }
    return super.canActivate(context) as Promise<boolean>;
  }
}
