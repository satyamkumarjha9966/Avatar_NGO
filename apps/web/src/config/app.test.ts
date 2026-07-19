import { describe, it, expect } from 'vitest';
import { appConfig } from '@/config/app';

describe('appConfig', () => {
  it('has default app name', () => {
    expect(appConfig.name).toBeTruthy();
  });

  it('has API base URL', () => {
    expect(appConfig.apiBaseUrl).toContain('/api/v1');
  });
});
