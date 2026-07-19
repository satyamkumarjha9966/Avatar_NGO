import { Router } from 'express';
import { authController } from './auth.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { authRateLimiter } from '../../middleware/auth-rate-limit.js';

const router = Router();

router.post('/register', authRateLimiter, (req, res, next) => {
  authController.register(req, res).catch(next);
});

router.post('/login', authRateLimiter, (req, res, next) => {
  authController.login(req, res).catch(next);
});

router.post('/refresh', authRateLimiter, (req, res, next) => {
  authController.refresh(req, res).catch(next);
});

router.post('/logout', authenticate, (req, res, next) => {
  authController.logout(req, res).catch(next);
});

router.get('/me', authenticate, (req, res, next) => {
  authController.me(req, res).catch(next);
});

router.post('/verify-email', (req, res, next) => {
  authController.verifyEmail(req, res).catch(next);
});

router.post('/forgot-password', authRateLimiter, (req, res, next) => {
  authController.forgotPassword(req, res).catch(next);
});

router.post('/reset-password', authRateLimiter, (req, res, next) => {
  authController.resetPassword(req, res).catch(next);
});

router.post('/change-password', authenticate, (req, res, next) => {
  authController.changePassword(req, res).catch(next);
});

router.get('/sessions', authenticate, (req, res, next) => {
  authController.sessions(req, res).catch(next);
});

router.delete('/sessions/:id', authenticate, (req, res, next) => {
  authController.revokeSession(req, res).catch(next);
});

router.post('/sessions/revoke-all', authenticate, (req, res, next) => {
  authController.revokeAllSessions(req, res).catch(next);
});

router.post('/totp/setup', authenticate, (req, res, next) => {
  authController.setupTotp(req, res).catch(next);
});

router.post('/totp/verify', authenticate, (req, res, next) => {
  authController.verifyTotp(req, res).catch(next);
});

export default router;
