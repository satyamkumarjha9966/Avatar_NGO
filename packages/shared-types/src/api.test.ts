import { describe, it, expect } from 'vitest';
import type { ApiSuccessResponse } from './api.js';

describe('shared-types', () => {
  it('defines ApiSuccessResponse shape', () => {
    const response: ApiSuccessResponse<{ id: string }> = {
      success: true,
      message: 'OK',
      data: { id: '1' },
    };
    expect(response.success).toBe(true);
  });
});
