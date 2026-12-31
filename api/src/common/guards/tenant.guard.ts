import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { AuthenticatedUser } from '../interfaces/authenticated-user.interface';

/**
 * Enforces multi-tenant isolation using the authenticated user's gymId.
 * Rejects any cross-gym access attempt via route params, headers, or body.
 */
@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{
      user?: AuthenticatedUser;
      params?: Record<string, string>;
      body?: Record<string, unknown>;
      headers?: Record<string, string | string[] | undefined>;
      tenantGymId?: string | null;
    }>();

    const user = request.user;
    if (!user) {
      throw new ForbiddenException('Authentication required.');
    }

    const requestedGymId =
      request.params?.gymId ??
      (typeof request.headers?.['x-gym-id'] === 'string'
        ? request.headers['x-gym-id']
        : undefined) ??
      (typeof request.body?.gymId === 'string' ? request.body.gymId : undefined);

    if (user.role === UserRole.PLATFORM_ADMIN) {
      request.tenantGymId = requestedGymId ?? null;
      return true;
    }

    if (!user.gymId) {
      throw new ForbiddenException('User is not associated with any gym.');
    }

    if (requestedGymId && requestedGymId !== user.gymId) {
      throw new ForbiddenException('Cross-tenant gym access is forbidden.');
    }

    request.tenantGymId = user.gymId;
    return true;
  }
}

