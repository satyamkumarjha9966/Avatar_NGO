import type { Response } from 'express';
import type { ApiSuccessResponse } from '@avataar/shared-types';

export function sendSuccess<T>(
  res: Response,
  data: T,
  message = 'Operation completed successfully.',
  statusCode = 200,
  meta?: Record<string, unknown>,
): void {
  const response: ApiSuccessResponse<T> = {
    success: true,
    message,
    data,
    ...(meta ? { meta } : {}),
  };
  res.status(statusCode).json(response);
}
