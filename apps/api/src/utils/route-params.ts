import type { Request } from 'express';
import { AppError } from '../middleware/error-handler.js';

export function getRouteParam(req: Request, key: string): string {
  const value = req.params[key];
  if (typeof value === 'string' && value.length > 0) return value;
  throw new AppError(400, `Invalid route parameter: ${key}`, 'INVALID_PARAM');
}
