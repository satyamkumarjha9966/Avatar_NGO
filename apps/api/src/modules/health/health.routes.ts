import { Router } from 'express';
import type { HealthStatus, ReadinessStatus } from '@avataar/shared-types';
import { env } from '../../config/env.js';
import { getDatabaseStatus } from '../../database/connection.js';
import { getRedisStatus } from '../../database/redis.js';

const router = Router();

router.get('/health', async (_req, res) => {
  const dbStatus = getDatabaseStatus();
  const redisStatus = await getRedisStatus();

  const status: HealthStatus = {
    status: dbStatus === 'connected' && redisStatus === 'connected' ? 'ok' : 'degraded',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: '1.0.0',
    services: {
      database: dbStatus,
      redis: redisStatus,
    },
  };

  const httpStatus = status.status === 'ok' ? 200 : 503;
  res.status(httpStatus).json({
    success: true,
    message: 'Health check completed.',
    data: status,
  });
});

router.get('/ready', async (_req, res) => {
  const dbReady = getDatabaseStatus() === 'connected';
  const redisReady = (await getRedisStatus()) === 'connected';

  const readiness: ReadinessStatus = {
    ready: dbReady && redisReady,
    checks: {
      database: dbReady,
      redis: redisReady,
    },
  };

  res.status(readiness.ready ? 200 : 503).json({
    success: readiness.ready,
    message: readiness.ready ? 'Service is ready.' : 'Service is not ready.',
    data: readiness,
  });
});

router.get('/live', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Service is alive.',
    data: { alive: true, app: env.APP_NAME },
  });
});

export default router;
