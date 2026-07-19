import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';

describe('Security', () => {
  const app = createApp();

  it('returns security headers via helmet', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');
  });

  it('rejects unauthenticated access to protected routes', async () => {
    const endpoints = [
      '/api/v1/users',
      '/api/v1/donations',
      '/api/v1/finance/funds',
      '/api/v1/reports/dashboard',
      '/api/v1/audit',
    ];
    for (const path of endpoints) {
      const res = await request(app).get(path);
      expect(res.status).toBe(401);
    }
  });

  it('does not expose password hash in login response', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'nonexistent@test.com',
      password: 'WrongPassword1',
    });
    expect(res.status).toBe(401);
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|argon2/i);
  });

  it('sanitizes mongo operators in request body', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: { $gt: '' },
      password: 'test',
    });
    expect([400, 401, 422]).toContain(res.status);
  });
});
