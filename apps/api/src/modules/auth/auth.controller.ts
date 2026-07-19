import type { Request, Response } from 'express';
import {
  loginSchema,
  registerSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  verifyEmailSchema,
  totpVerifySchema,
} from '@avataar/shared-validation';
import { authService } from './auth.service.js';
import { sendSuccess } from '../../shared/response.js';
import { getRequestContext } from '../../utils/auth-helpers.js';
import {
  setRefreshTokenCookie,
  clearRefreshTokenCookie,
  REFRESH_TOKEN_COOKIE,
} from '../../utils/cookies.js';
import type { LoginResponse } from '@avataar/shared-types';
import { findSessionByRefreshToken } from './session.repository.js';

type AuthResult = LoginResponse & {
  dashboardPath?: string;
  _refreshToken: string;
  _sessionExpiresAt: Date;
};

export class AuthController {
  async register(req: Request, res: Response) {
    const input = registerSchema.parse(req.body);
    const result = await authService.register(input, getRequestContext(req));
    sendSuccess(res, result, result.message, 201);
  }

  async login(req: Request, res: Response) {
    const input = loginSchema.parse(req.body);
    const result = await authService.login(
      input.email,
      input.password,
      input.totpCode,
      getRequestContext(req),
    ) as AuthResult;

    const { _refreshToken, _sessionExpiresAt, dashboardPath, ...response } = result;
    setRefreshTokenCookie(res, _refreshToken, _sessionExpiresAt);
    sendSuccess(res, { ...response, dashboardPath }, 'Login successful.');
  }

  async refresh(req: Request, res: Response) {
    const refreshToken = req.cookies[REFRESH_TOKEN_COOKIE] as string | undefined;
    if (!refreshToken) {
      clearRefreshTokenCookie(res);
      res.status(401).json({
        success: false,
        message: 'Refresh token not found.',
        code: 'REFRESH_TOKEN_MISSING',
      });
      return;
    }

    try {
      const result = await authService.refresh(refreshToken, getRequestContext(req)) as AuthResult;
      const { _refreshToken, _sessionExpiresAt, ...response } = result;
      setRefreshTokenCookie(res, _refreshToken, _sessionExpiresAt);
      sendSuccess(res, response, 'Token refreshed.');
    } catch (error) {
      const existingSession = await findSessionByRefreshToken(refreshToken);
      if (!existingSession) {
        await authService.handleRefreshTokenReuse(refreshToken, getRequestContext(req));
      }
      throw error;
    }
  }

  async logout(req: Request, res: Response) {
    const refreshToken = req.cookies[REFRESH_TOKEN_COOKIE] as string | undefined;
    await authService.logout(refreshToken, req.sessionId, getRequestContext(req));
    clearRefreshTokenCookie(res);
    sendSuccess(res, null, 'Logged out successfully.');
  }

  async me(req: Request, res: Response) {
    const user = await authService.getMe(req.user!.id);
    sendSuccess(res, user);
  }

  async verifyEmail(req: Request, res: Response) {
    const { token } = verifyEmailSchema.parse(req.body);
    await authService.verifyEmail(token, getRequestContext(req));
    sendSuccess(res, null, 'Email verified successfully.');
  }

  async forgotPassword(req: Request, res: Response) {
    const { email } = forgotPasswordSchema.parse(req.body);
    const result = await authService.forgotPassword(email, getRequestContext(req));
    sendSuccess(res, result, result.message);
  }

  async resetPassword(req: Request, res: Response) {
    const { token, password } = resetPasswordSchema.parse(req.body);
    await authService.resetPassword(token, password, getRequestContext(req));
    sendSuccess(res, null, 'Password reset successfully. Please login.');
  }

  async changePassword(req: Request, res: Response) {
    const { currentPassword, password } = changePasswordSchema.parse(req.body);
    await authService.changePassword(req.user!.id, currentPassword, password, getRequestContext(req));
    sendSuccess(res, null, 'Password changed successfully.');
  }

  async sessions(req: Request, res: Response) {
    const sessions = await authService.listSessions(req.user!.id, req.sessionId);
    sendSuccess(res, sessions);
  }

  async revokeSession(req: Request, res: Response) {
    await authService.revokeUserSession(req.user!.id, String(req.params.id), getRequestContext(req));
    sendSuccess(res, null, 'Session revoked.');
  }

  async revokeAllSessions(req: Request, res: Response) {
    await authService.revokeAllSessions(req.user!.id, getRequestContext(req));
    clearRefreshTokenCookie(res);
    sendSuccess(res, null, 'All sessions revoked.');
  }

  async setupTotp(req: Request, res: Response) {
    const result = await authService.setupTotp(req.user!.id);
    sendSuccess(res, result, 'Scan the QR code with your authenticator app.');
  }

  async verifyTotp(req: Request, res: Response) {
    const { totpCode } = totpVerifySchema.parse(req.body);
    await authService.verifyAndEnableTotp(req.user!.id, totpCode, getRequestContext(req));
    sendSuccess(res, null, 'Two-factor authentication enabled.');
  }
}

export const authController = new AuthController();
