import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { connectDatabase, disconnectDatabase } from './database/connection.js';
import { connectRedis, disconnectRedis } from './database/redis.js';
import { seedDatabase } from './database/seed.js';
import { initSocketServer, closeSocketServer } from './socket/socket.server.js';
import {
  initNotificationQueues,
  closeNotificationQueues,
} from './modules/notifications/notification.queue.js';

async function bootstrap(): Promise<void> {
  await connectDatabase();
  await connectRedis();
  await seedDatabase();

  const app = createApp();

  const server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, `${env.APP_NAME} API started`);
  });

  initSocketServer(server);
  initNotificationQueues();

  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'Shutting down gracefully');
    server.close(async () => {
      await closeSocketServer();
      await closeNotificationQueues();
      await disconnectRedis();
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

bootstrap().catch((error) => {
  logger.fatal({ err: error }, 'Failed to start server');
  process.exit(1);
});
