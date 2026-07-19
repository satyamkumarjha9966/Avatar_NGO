import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { env, corsOrigins } from '../config/env.js';
import { logger } from '../config/logger.js';
import { verifyAccessToken } from '../utils/jwt.js';
import { findUserById, getUserRoles } from '../modules/users/user.repository.js';
import type { IRole } from '../modules/roles/role.model.js';
import { getSessionById } from '../modules/auth/session.repository.js';
import type { Notification } from '@avataar/shared-types';

let io: Server | null = null;

export function initSocketServer(httpServer: HttpServer): Server {
  io = new Server(httpServer, {
    cors: {
      origin: corsOrigins,
      credentials: true,
    },
    path: '/socket.io',
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token as string | undefined;
      if (!token) {
        next(new Error('Authentication required'));
        return;
      }

      const payload = await verifyAccessToken(token);
      const session = await getSessionById(payload.sid);
      if (!session || session.isRevoked || session.expiresAt < new Date()) {
        next(new Error('Session invalid'));
        return;
      }

      const user = await findUserById(payload.sub);
      if (!user || !user.isActive) {
        next(new Error('Account inactive'));
        return;
      }

      const roles = await getUserRoles(user);
      socket.data.userId = user._id.toString();
      socket.data.roles = roles.map((r: IRole) => r.name);
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.data.userId as string;
    const room = `user:${userId}`;
    void socket.join(room);
    logger.debug({ userId, socketId: socket.id }, 'Socket connected');

    socket.on('disconnect', () => {
      logger.debug({ userId, socketId: socket.id }, 'Socket disconnected');
    });
  });

  logger.info('Socket.IO server initialized');
  return io;
}

export function emitNotificationToUser(userId: string, notification: Notification): void {
  if (!io) return;
  io.to(`user:${userId}`).emit('notification', notification);
}

export function getSocketServer(): Server | null {
  return io;
}

export async function closeSocketServer(): Promise<void> {
  if (io) {
    await new Promise<void>((resolve) => {
      io!.close(() => resolve());
    });
    io = null;
  }
}
