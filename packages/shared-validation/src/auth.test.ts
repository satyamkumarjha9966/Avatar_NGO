import { describe, expect, it } from 'vitest';
import { loginSchema, paginationQuerySchema } from './auth.js';

describe('shared-validation', () => {
  it('validates pagination defaults', () => {
    const result = paginationQuerySchema.parse({});
    expect(result.page).toBe(1);
    expect(result.limit).toBe(20);
  });

  it('rejects invalid login email', () => {
    const result = loginSchema.safeParse({ email: 'bad', password: 'test' });
    expect(result.success).toBe(false);
  });
});
