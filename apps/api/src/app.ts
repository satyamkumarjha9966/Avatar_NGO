import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import mongoSanitize from 'express-mongo-sanitize';
import rateLimit from 'express-rate-limit';
import type { Request } from 'express';
import { pinoHttp } from 'pino-http';
import { env, corsOrigins } from './config/env.js';
import { logger } from './config/logger.js';
import { requestIdMiddleware } from './middleware/request-id.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import healthRoutes from './modules/health/health.routes.js';
import authRoutes from './modules/auth/auth.routes.js';
import userRoutes from './modules/users/user.routes.js';
import roleRoutes from './modules/roles/role.routes.js';
import settingsRoutes from './modules/settings/settings.routes.js';
import cmsRoutes from './modules/cms/cms.routes.js';
import publicRoutes from './modules/public/public.routes.js';
import membershipPlanRoutes from './modules/membership/membership-plan.routes.js';
import membershipApplicationRoutes from './modules/membership/membership-application.routes.js';
import memberRoutes from './modules/membership/member.routes.js';
import membershipRenewalRoutes from './modules/membership/membership-renewal.routes.js';
import paymentRoutes from './modules/payments/payment.routes.js';
import donationRoutes from './modules/donations/donation.routes.js';
import campaignRoutes from './modules/campaigns/campaign.routes.js';
import programRoutes, { beneficiaryRoutes } from './modules/programs/program.routes.js';
import financeRoutes from './modules/finance/finance.routes.js';
import volunteerRoutes from './modules/volunteers/volunteer.routes.js';
import meetingRoutes from './modules/meetings/meeting.routes.js';
import notificationRoutes from './modules/notifications/notification.routes.js';
import uploadRoutes from './modules/uploads/upload.routes.js';
import reportRoutes from './modules/reports/report.routes.js';
import auditRoutes from './modules/audit/audit.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';
import { razorpayWebhookHandler } from './modules/payments/payment.controller.js';

export function createApp() {
  const app = express();

  if (env.TRUST_PROXY) {
    app.set('trust proxy', 1);
  }

  app.use(requestIdMiddleware);
  app.use(
    pinoHttp({
      logger,
      genReqId: (req: Request) => req.requestId,
      customProps: (req: Request) => ({ requestId: req.requestId }),
    }),
  );

  app.use(helmet());
  app.use(
    cors({
      origin: corsOrigins,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID', 'X-Razorpay-Signature'],
    }),
  );

  // Razorpay webhook must receive raw body for signature verification
  app.post(
    `${env.API_PREFIX}/payments/razorpay/webhook`,
    express.raw({ type: 'application/json' }),
    (req, res, next) => razorpayWebhookHandler(req, res).catch(next),
  );

  app.use(express.json({ limit: env.REQUEST_BODY_LIMIT }));
  app.use(express.urlencoded({ extended: true, limit: env.REQUEST_BODY_LIMIT }));
  app.use(cookieParser());
  app.use(mongoSanitize());

  const generalLimiter = rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MINUTES * 60 * 1000,
    max: env.RATE_LIMIT_MAX_REQUESTS,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Too many requests. Please try again later.',
      code: 'RATE_LIMIT_EXCEEDED',
    },
  });

  app.use(generalLimiter);

  app.get('/', (_req, res) => {
    res.json({
      success: true,
      message: `${env.APP_NAME} API`,
      data: {
        version: '1.0.0',
        docs: env.ENABLE_SWAGGER ? env.SWAGGER_ROUTE : null,
      },
    });
  });

  app.use(healthRoutes);

  const apiRouter = express.Router();
  apiRouter.use('/auth', authRoutes);
  apiRouter.use('/users', userRoutes);
  apiRouter.use('/roles', roleRoutes);
  apiRouter.use('/settings', settingsRoutes);
  apiRouter.use('/cms', cmsRoutes);
  apiRouter.use('/public', publicRoutes);
  apiRouter.use('/membership-plans', membershipPlanRoutes);
  apiRouter.use('/membership-applications', membershipApplicationRoutes);
  apiRouter.use('/members', memberRoutes);
  apiRouter.use('/membership-renewals', membershipRenewalRoutes);
  apiRouter.use('/payments', paymentRoutes);
  apiRouter.use('/donations', donationRoutes);
  apiRouter.use('/campaigns', campaignRoutes);
  apiRouter.use('/programs', programRoutes);
  apiRouter.use('/beneficiaries', beneficiaryRoutes);
  apiRouter.use('/finance', financeRoutes);
  apiRouter.use('/volunteers', volunteerRoutes);
  apiRouter.use('/notifications', notificationRoutes);
  apiRouter.use('/uploads', uploadRoutes);
  apiRouter.use('/meetings', meetingRoutes);
  apiRouter.use('/reports', reportRoutes);
  apiRouter.use('/audit', auditRoutes);
  apiRouter.use('/admin', adminRoutes);

  apiRouter.get('/', (_req, res) => {
    res.json({
      success: true,
      message: `${env.APP_NAME} API v1`,
      data: { prefix: env.API_PREFIX },
    });
  });

  app.use(env.API_PREFIX, apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
