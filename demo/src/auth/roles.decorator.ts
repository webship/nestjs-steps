import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';
// The roles a route lets in; RolesGuard reads them.
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
