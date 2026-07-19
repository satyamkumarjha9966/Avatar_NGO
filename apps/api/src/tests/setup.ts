import { config } from 'dotenv';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { beforeAll, afterAll, vi } from 'vitest';
import mongoose from 'mongoose';
import Redis from 'ioredis-mock';

const __dirname = dirname(fileURLToPath(import.meta.url));

config({ path: resolve(__dirname, '../../.env') });
config({ path: resolve(__dirname, '../.env') });

let mongoServer: MongoMemoryServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  process.env.MONGODB_URI = uri;
  await mongoose.connect(uri);
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

vi.mock('../database/redis.js', () => {
  const client = new Redis();
  return {
    getRedisClient: () => client,
    connectRedis: async () => undefined,
    disconnectRedis: async () => undefined,
    getRedisStatus: async () => 'connected' as const,
  };
});
