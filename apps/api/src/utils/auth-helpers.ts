import type { Request } from 'express';
import type { AuthUser } from '@avataar/shared-types';
import type { IUser } from '../modules/users/user.model.js';
import type { IRole } from '../modules/roles/role.model.js';

export interface RequestContext {
  ipAddress?: string;
  userAgent?: string;
  requestId?: string;
}

export function getRequestContext(req: Request): RequestContext {
  return {
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
    requestId: req.requestId,
  };
}

export function buildAuthUser(
  user: IUser,
  roles: IRole[],
): AuthUser {
  const roleNames = roles.map((r) => r.name);
  const permissions = [...new Set(roles.flatMap((r) => r.permissions))];

  return {
    id: user._id.toString(),
    email: user.email,
    name: user.name,
    roles: roleNames,
    permissions,
    isActive: user.isActive,
    mustChangePassword: user.mustChangePassword,
    preferredLanguage: user.preferredLanguage,
  };
}

export function parseDeviceInfo(userAgent?: string): string {
  if (!userAgent) return 'Unknown device';
  if (userAgent.includes('Mobile')) return 'Mobile device';
  if (userAgent.includes('Windows')) return 'Windows';
  if (userAgent.includes('Mac')) return 'macOS';
  if (userAgent.includes('Linux')) return 'Linux';
  return 'Desktop browser';
}

export function getDashboardPath(roles: string[]): string {
  if (roles.includes('super_admin') || roles.includes('ngo_admin')) return '/dashboard/admin';
  if (roles.includes('finance_manager')) return '/dashboard/finance';
  if (roles.includes('program_manager')) return '/dashboard/programs';
  if (roles.includes('volunteer_coordinator')) return '/dashboard/volunteers';
  if (roles.includes('content_manager')) return '/dashboard/cms';
  if (roles.includes('auditor')) return '/dashboard/audit';
  if (roles.includes('member')) return '/dashboard/member';
  if (roles.includes('volunteer')) return '/dashboard/volunteer';
  if (roles.includes('donor')) return '/dashboard/donor';
  return '/dashboard';
}
