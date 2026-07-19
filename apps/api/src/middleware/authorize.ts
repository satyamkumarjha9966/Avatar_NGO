import type { Request, Response, NextFunction } from 'express';
import type { Permission } from '@avataar/shared-config';
import { AppError } from './error-handler.js';

export function requirePermission(...permissions: Permission[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, 'Authentication required.', 'UNAUTHORIZED'));
      return;
    }

    const hasPermission = permissions.some((p) => req.user!.permissions.includes(p));
    if (!hasPermission) {
      next(new AppError(403, 'You do not have permission to perform this action.', 'FORBIDDEN'));
      return;
    }

    next();
  };
}

export function requireAnyRole(...roles: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, 'Authentication required.', 'UNAUTHORIZED'));
      return;
    }

    const hasRole = roles.some((r) => req.user!.roles.includes(r));
    if (!hasRole) {
      next(new AppError(403, 'You do not have the required role.', 'FORBIDDEN'));
      return;
    }

    next();
  };
}
