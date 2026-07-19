import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

let isConnected = false;

export async function connectDatabase(): Promise<void> {
  if (isConnected) return;

  mongoose.set('strictQuery', true);

  await mongoose.connect(env.MONGODB_URI, {
    autoIndex: env.NODE_ENV !== 'production',
  });

  isConnected = true;
  logger.info('MongoDB connected');
}

export async function disconnectDatabase(): Promise<void> {
  if (!isConnected) return;
  await mongoose.disconnect();
  isConnected = false;
  logger.info('MongoDB disconnected');
}

export function getDatabaseStatus(): 'connected' | 'disconnected' | 'unknown' {
  const state = mongoose.connection.readyState;
  if (state === 1) return 'connected';
  if (state === 0 || state === 3) return 'disconnected';
  return 'unknown';
}

export { mongoose };
