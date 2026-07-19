import { config } from 'dotenv';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

config({ path: resolve(__dirname, '../../.env') });
config({ path: resolve(__dirname, '../.env') });

import { parseApiEnv } from '@avataar/shared-config';

export const env = parseApiEnv(process.env);

export const corsOrigins = env.CORS_ALLOWED_ORIGINS.split(',').map((origin: string) => origin.trim());
