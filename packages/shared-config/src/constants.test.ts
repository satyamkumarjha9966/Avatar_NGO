import { describe, expect, it } from 'vitest';
import { APP_NAME, PERMISSIONS, ROLE_PERMISSIONS } from './constants.js';

describe('shared-config constants', () => {
  it('has default app name', () => {
    expect(APP_NAME).toBe('Avataar');
  });

  it('defines permissions for super admin', () => {
    expect(ROLE_PERMISSIONS.super_admin).toEqual(PERMISSIONS);
  });
});
