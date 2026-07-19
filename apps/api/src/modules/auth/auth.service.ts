import { authenticator } from 'otplib';
import type { RegisterInput } from '@avataar/shared-validation';
import type { AuthUser, LoginResponse, SessionInfo } from '@avataar/shared-types';
import { env } from '../../config/env.js';
import { AppError } from '../../middleware/error-handler.js';
import { UserModel, type IUser } from '../users/user.model.js';
import { findUserByEmail, findUserById, createUser, getUserRoles } from '../users/user.repository.js';
import { findRoleByName } from '../roles/role.repository.js';
import {
  createSession,
  findSessionByRefreshToken,
  rotateSessionRefreshToken,
  revokeSession,
  revokeSessionFamily,
  revokeAllUserSessions,
  getUserSessions,
  getSessionById,
} from './session.repository.js';
import { createAuditLog } from '../audit/audit.service.js';
import {
  hashPassword,
  verifyPassword,
  generateSecureToken,
  hashToken,
} from '../../utils/crypto.js';
import { signAccessToken } from '../../utils/jwt.js';
import { createRefreshToken } from '../../utils/cookies.js';
import { encrypt, decrypt } from '../../utils/encryption.js';
import {
  buildAuthUser,
  parseDeviceInfo,
  getDashboardPath,
  type RequestContext,
} from '../../utils/auth-helpers.js';
import { logger } from '../../config/logger.js';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;

export class AuthService {
  async register(input: RegisterInput, ctx: RequestContext) {
    const existing = await findUserByEmail(input.email);
    if (existing) {
      throw new AppError(409, 'An account with this email already exists.', 'EMAIL_EXISTS');
    }

    const donorRole = await findRoleByName('donor');
    if (!donorRole) {
      throw new AppError(500, 'Default role not configured.', 'ROLE_NOT_FOUND');
    }

    const verificationToken = generateSecureToken();
    const passwordHash = await hashPassword(input.password);

    const user = await createUser({
      name: input.name,
      email: input.email.toLowerCase(),
      passwordHash,
      roles: [donorRole._id],
      preferredLanguage: input.preferredLanguage,
      emailVerified: false,
    });

    await UserModel.findByIdAndUpdate(user._id, {
      emailVerificationTokenHash: hashToken(verificationToken),
      emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    logger.info({ email: user.email, token: verificationToken }, 'Email verification token (dev)');

    await createAuditLog({
      actorId: user._id.toString(),
      actorEmail: user.email,
      action: 'user.registered',
      entityType: 'User',
      entityId: user._id.toString(),
      ...ctx,
    });

    const roles = await getUserRoles(user);
    return {
      user: buildAuthUser(user, roles),
      message: 'Registration successful. Please verify your email.',
    };
  }

  async login(
    email: string,
    password: string,
    totpCode: string | undefined,
    ctx: RequestContext,
  ): Promise<LoginResponse & { dashboardPath: string }> {
    const user = await findUserByEmail(email, true);
    if (!user || !user.passwordHash) {
      await this.recordFailedLogin(email, ctx);
      throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    if (user.lockoutUntil && user.lockoutUntil > new Date()) {
      throw new AppError(423, 'Account temporarily locked. Try again later.', 'ACCOUNT_LOCKED');
    }

    if (!user.isActive) {
      throw new AppError(403, 'Account is deactivated.', 'ACCOUNT_DEACTIVATED');
    }

    const validPassword = await verifyPassword(user.passwordHash, password);
    if (!validPassword) {
      await this.handleFailedLogin(user, ctx);
      throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    if (user.totpEnabled && env.ENABLE_TWO_FACTOR_AUTH) {
      if (!totpCode) {
        throw new AppError(401, 'Two-factor authentication code required.', 'TOTP_REQUIRED');
      }
      const secret = user.totpSecret ? decrypt(user.totpSecret) : '';
      const validTotp = authenticator.verify({ token: totpCode, secret });
      if (!validTotp) {
        throw new AppError(401, 'Invalid two-factor authentication code.', 'INVALID_TOTP');
      }
    }

    user.failedLoginAttempts = 0;
    user.lockoutUntil = undefined;
    user.lastLoginAt = new Date();
    await user.save();

    const roles = await getUserRoles(user);
    const refreshToken = createRefreshToken();
    const session = await createSession({
      userId: user._id,
      refreshToken,
      deviceInfo: parseDeviceInfo(ctx.userAgent),
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });

    const accessToken = await signAccessToken(user._id.toString(), session._id.toString());

    await createAuditLog({
      actorId: user._id.toString(),
      actorEmail: user.email,
      action: 'auth.login_success',
      entityType: 'Session',
      entityId: session._id.toString(),
      ...ctx,
    });

    return {
      user: buildAuthUser(user, roles),
      tokens: { accessToken, expiresIn: env.JWT_ACCESS_EXPIRES_IN },
      dashboardPath: getDashboardPath(roles.map((r) => r.name)),
      _refreshToken: refreshToken,
      _sessionExpiresAt: session.expiresAt,
    } as LoginResponse & { dashboardPath: string; _refreshToken: string; _sessionExpiresAt: Date };
  }

  async refresh(refreshToken: string, ctx: RequestContext) {
    const session = await findSessionByRefreshToken(refreshToken);
    if (!session) {
      throw new AppError(401, 'Invalid or expired refresh token.', 'INVALID_REFRESH_TOKEN');
    }

    const user = await findUserById(session.userId.toString());
    if (!user || !user.isActive) {
      await revokeSession(session._id.toString(), 'user_inactive');
      throw new AppError(401, 'Session is no longer valid.', 'SESSION_INVALID');
    }

    const newRefreshToken = createRefreshToken();
    await rotateSessionRefreshToken(session, newRefreshToken);

    const roles = await getUserRoles(user);
    const accessToken = await signAccessToken(user._id.toString(), session._id.toString());

    return {
      user: buildAuthUser(user, roles),
      tokens: { accessToken, expiresIn: env.JWT_ACCESS_EXPIRES_IN },
      _refreshToken: newRefreshToken,
      _sessionExpiresAt: session.expiresAt,
    } as LoginResponse & { _refreshToken: string; _sessionExpiresAt: Date };
  }

  async logout(refreshToken: string | undefined, sessionId: string | undefined, ctx: RequestContext) {
    if (refreshToken) {
      const session = await findSessionByRefreshToken(refreshToken);
      if (session) {
        await revokeSession(session._id.toString(), 'logout');
      }
    } else if (sessionId) {
      await revokeSession(sessionId, 'logout');
    }

    await createAuditLog({
      action: 'auth.logout',
      entityType: 'Session',
      entityId: sessionId,
      ...ctx,
    });
  }

  async handleRefreshTokenReuse(refreshToken: string, ctx: RequestContext) {
    const session = await SessionModel_findRevokedByToken(refreshToken);
    if (session) {
      await revokeSessionFamily(session.familyId, 'refresh_token_reuse');
      await createAuditLog({
        actorId: session.userId.toString(),
        action: 'auth.refresh_token_reuse',
        entityType: 'Session',
        entityId: session._id.toString(),
        reason: 'Refresh token reuse detected',
        ...ctx,
      });
    }
    throw new AppError(401, 'Session revoked due to security concern. Please login again.', 'TOKEN_REUSE');
  }

  async getMe(userId: string): Promise<AuthUser> {
    const user = await findUserById(userId);
    if (!user) throw new AppError(404, 'User not found.', 'USER_NOT_FOUND');
    const roles = await getUserRoles(user);
    return buildAuthUser(user, roles);
  }

  async verifyEmail(token: string, ctx: RequestContext) {
    const tokenHash = hashToken(token);
    const user = await UserModel.findOne({
      emailVerificationTokenHash: tokenHash,
      emailVerificationExpires: { $gt: new Date() },
    }).select('+emailVerificationTokenHash');

    if (!user) {
      throw new AppError(400, 'Invalid or expired verification token.', 'INVALID_TOKEN');
    }

    user.emailVerified = true;
    user.emailVerificationTokenHash = undefined;
    user.emailVerificationExpires = undefined;
    await user.save();

    await createAuditLog({
      actorId: user._id.toString(),
      actorEmail: user.email,
      action: 'auth.email_verified',
      entityType: 'User',
      entityId: user._id.toString(),
      ...ctx,
    });
  }

  async forgotPassword(email: string, ctx: RequestContext) {
    const user = await findUserByEmail(email);
    if (!user) {
      return { message: 'If an account exists, a reset link has been sent.' };
    }

    const resetToken = generateSecureToken();
    await UserModel.findByIdAndUpdate(user._id, {
      passwordResetTokenHash: hashToken(resetToken),
      passwordResetExpires: new Date(Date.now() + 60 * 60 * 1000),
    });

    logger.info({ email: user.email, token: resetToken }, 'Password reset token (dev)');

    await createAuditLog({
      actorId: user._id.toString(),
      actorEmail: user.email,
      action: 'auth.password_reset_requested',
      entityType: 'User',
      entityId: user._id.toString(),
      ...ctx,
    });

    return { message: 'If an account exists, a reset link has been sent.' };
  }

  async resetPassword(token: string, password: string, ctx: RequestContext) {
    const tokenHash = hashToken(token);
    const user = await UserModel.findOne({
      passwordResetTokenHash: tokenHash,
      passwordResetExpires: { $gt: new Date() },
    }).select('+passwordResetTokenHash');

    if (!user) {
      throw new AppError(400, 'Invalid or expired reset token.', 'INVALID_TOKEN');
    }

    user.passwordHash = await hashPassword(password);
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpires = undefined;
    user.mustChangePassword = false;
    user.failedLoginAttempts = 0;
    user.lockoutUntil = undefined;
    await user.save();

    await revokeAllUserSessions(user._id.toString(), 'password_reset');

    await createAuditLog({
      actorId: user._id.toString(),
      actorEmail: user.email,
      action: 'auth.password_reset',
      entityType: 'User',
      entityId: user._id.toString(),
      ...ctx,
    });
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string, ctx: RequestContext) {
    const user = await findUserById(userId, true);
    if (!user || !user.passwordHash) {
      throw new AppError(404, 'User not found.', 'USER_NOT_FOUND');
    }

    const valid = await verifyPassword(user.passwordHash, currentPassword);
    if (!valid) {
      throw new AppError(401, 'Current password is incorrect.', 'INVALID_PASSWORD');
    }

    user.passwordHash = await hashPassword(newPassword);
    user.mustChangePassword = false;
    await user.save();

    await createAuditLog({
      actorId: user._id.toString(),
      actorEmail: user.email,
      action: 'auth.password_changed',
      entityType: 'User',
      entityId: user._id.toString(),
      ...ctx,
    });
  }

  async listSessions(userId: string, currentSessionId?: string): Promise<SessionInfo[]> {
    const sessions = await getUserSessions(userId);
    return sessions.map((s) => ({
      id: s._id.toString(),
      deviceInfo: s.deviceInfo,
      ipAddress: s.ipAddress,
      lastActiveAt: s.lastActiveAt.toISOString(),
      createdAt: s.createdAt.toISOString(),
      isCurrent: s._id.toString() === currentSessionId,
    })) as SessionInfo[];
  }

  async revokeUserSession(userId: string, sessionId: string, ctx: RequestContext) {
    const session = await getSessionById(sessionId);
    if (!session || session.userId.toString() !== userId) {
      throw new AppError(404, 'Session not found.', 'SESSION_NOT_FOUND');
    }
    await revokeSession(sessionId, 'user_revoked');
    await createAuditLog({
      actorId: userId,
      action: 'auth.session_revoked',
      entityType: 'Session',
      entityId: sessionId,
      ...ctx,
    });
  }

  async revokeAllSessions(userId: string, ctx: RequestContext) {
    await revokeAllUserSessions(userId, 'user_revoked_all');
    await createAuditLog({
      actorId: userId,
      action: 'auth.sessions_revoked_all',
      entityType: 'User',
      entityId: userId,
      ...ctx,
    });
  }

  async setupTotp(userId: string) {
    if (!env.ENABLE_TWO_FACTOR_AUTH) {
      throw new AppError(400, 'Two-factor authentication is disabled.', 'TOTP_DISABLED');
    }
    const user = await findUserById(userId, true);
    if (!user) throw new AppError(404, 'User not found.', 'USER_NOT_FOUND');

    const secret = authenticator.generateSecret();
    const encrypted = encrypt(secret);
    await UserModel.findByIdAndUpdate(userId, { totpSecret: encrypted });

    const otpauth = authenticator.keyuri(user.email, env.TOTP_ISSUER, secret);
    return { secret, otpauth };
  }

  async verifyAndEnableTotp(userId: string, totpCode: string, ctx: RequestContext) {
    const user = await findUserById(userId, true);
    if (!user?.totpSecret) {
      throw new AppError(400, 'TOTP setup not initiated.', 'TOTP_NOT_SETUP');
    }

    const secret = decrypt(user.totpSecret);
    const valid = authenticator.verify({ token: totpCode, secret });
    if (!valid) {
      throw new AppError(400, 'Invalid TOTP code.', 'INVALID_TOTP');
    }

    user.totpEnabled = true;
    await user.save();

    await createAuditLog({
      actorId: userId,
      action: 'auth.totp_enabled',
      entityType: 'User',
      entityId: userId,
      ...ctx,
    });
  }

  private async handleFailedLogin(user: IUser, ctx: RequestContext) {
    user.failedLoginAttempts += 1;
    if (user.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
      user.lockoutUntil = new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000);
    }
    await user.save();

    await createAuditLog({
      actorEmail: user.email,
      action: 'auth.login_failed',
      entityType: 'User',
      entityId: user._id.toString(),
      metadata: { attempts: user.failedLoginAttempts },
      ...ctx,
    });
  }

  private async recordFailedLogin(email: string, ctx: RequestContext) {
    await createAuditLog({
      actorEmail: email,
      action: 'auth.login_failed',
      entityType: 'User',
      metadata: { reason: 'user_not_found' },
      ...ctx,
    });
  }
}

async function SessionModel_findRevokedByToken(refreshToken: string) {
  const { SessionModel } = await import('./session.model.js');
  return SessionModel.findOne({ refreshTokenHash: hashToken(refreshToken) });
}

export const authService = new AuthService();
