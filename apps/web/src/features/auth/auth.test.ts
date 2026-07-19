import { describe, it, expect } from 'vitest';
import { isApiError } from '@/features/auth/AuthContext';

describe('isApiError', () => {
  it('identifies API error responses', () => {
    expect(isApiError({ success: false, message: 'Error', code: 'ERR' })).toBe(true);
    expect(isApiError({ success: true, message: 'OK', data: {} })).toBe(false);
  });
});
