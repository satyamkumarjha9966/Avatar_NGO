import type { Request, Response, NextFunction } from 'express';
import { AppError } from './error-handler.js';
import { verifyAccessToken } from '../utils/jwt.js';
import { findUserById, getUserRoles } from '../modules/users/user.repository.js';
import { buildAuthUser } from '../utils/auth-helpers.js';
import { getSessionById } from '../modules/auth/session.repository.js';

export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      throw new AppError(401, 'Authentication required.', 'UNAUTHORIZED');
    }

    const token = authHeader.slice(7);
    const payload = await verifyAccessToken(token);

    const session = await getSessionById(payload.sid);
    if (!session || session.isRevoked || session.expiresAt < new Date()) {
      throw new AppError(401, 'Session is no longer valid.', 'SESSION_INVALID');
    }

    const user = await findUserById(payload.sub);
    if (!user || !user.isActive) {
      throw new AppError(401, 'Account is not active.', 'ACCOUNT_INACTIVE');
    }

    const roles = await getUserRoles(user);
    req.user = buildAuthUser(user, roles);
    req.sessionId = payload.sid;
    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
      return;
    }
    next(new AppError(401, 'Invalid or expired token.', 'INVALID_TOKEN'));
  }
}

export function optionalAuthenticate(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    next();
    return;
  }
  void authenticate(req, _res, next);
}
