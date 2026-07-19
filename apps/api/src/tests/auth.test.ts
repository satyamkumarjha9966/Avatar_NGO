import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { RoleModel } from '../modules/roles/role.model.js';
import { UserModel } from '../modules/users/user.model.js';
import { PermissionModel } from '../modules/roles/permission.model.js';
import { hashPassword } from '../utils/crypto.js';
import { PERMISSIONS, ROLE_PERMISSIONS } from '@avataar/shared-config';

describe('Auth API', () => {
  const app = createApp();

  beforeAll(async () => {
    for (const key of PERMISSIONS) {
      await PermissionModel.findOneAndUpdate(
        { key },
        { key, name: key, category: 'Test', isSystem: true },
        { upsert: true },
      );
    }
    for (const [name, permissions] of Object.entries(ROLE_PERMISSIONS)) {
      await RoleModel.findOneAndUpdate(
        { name },
        { name, displayName: name, permissions: [...permissions], isSystem: true, isActive: true },
        { upsert: true },
      );
    }
  });

  beforeEach(async () => {
    await UserModel.deleteMany({});
  });

  afterAll(async () => {
    await UserModel.deleteMany({});
  });

  it('POST /api/v1/auth/register creates a user', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Test Donor',
      email: 'donor@test.com',
      password: 'Password1',
      confirmPassword: 'Password1',
      preferredLanguage: 'en',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('donor@test.com');
  });

  it('POST /api/v1/auth/login returns tokens', async () => {
    const donorRole = await RoleModel.findOne({ name: 'donor' });
    await UserModel.create({
      name: 'Login User',
      email: 'login@test.com',
      passwordHash: await hashPassword('Password1'),
      roles: [donorRole!._id],
      emailVerified: true,
      isActive: true,
      preferredLanguage: 'en',
    });

    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'login@test.com',
      password: 'Password1',
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.tokens.accessToken).toBeDefined();
    expect(res.headers['set-cookie']).toBeDefined();
  });

  it('GET /api/v1/auth/me requires authentication', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
  });

  it('POST /api/v1/auth/refresh rotates tokens', async () => {
    const donorRole = await RoleModel.findOne({ name: 'donor' });
    await UserModel.create({
      name: 'Refresh User',
      email: 'refresh@test.com',
      passwordHash: await hashPassword('Password1'),
      roles: [donorRole!._id],
      emailVerified: true,
      isActive: true,
      preferredLanguage: 'en',
    });

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'refresh@test.com',
      password: 'Password1',
    });

    const cookies = loginRes.headers['set-cookie'];
    const cookie = Array.isArray(cookies) ? cookies : cookies ? [cookies] : [];

    const refreshRes = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookie);

    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.tokens.accessToken).toBeDefined();
  });

  it('GET /api/v1/users requires users.view permission', async () => {
    const staffRole = await RoleModel.findOne({ name: 'staff' });
    await UserModel.create({
      name: 'Staff User',
      email: 'staff@test.com',
      passwordHash: await hashPassword('Password1'),
      roles: [staffRole!._id],
      emailVerified: true,
      isActive: true,
      preferredLanguage: 'en',
    });

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'staff@test.com',
      password: 'Password1',
    });

    const token = loginRes.body.data.tokens.accessToken;

    const res = await request(app)
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
  });

  it('GET /api/v1/users works for super admin', async () => {
    const adminRole = await RoleModel.findOne({ name: 'super_admin' });
    await UserModel.create({
      name: 'Admin User',
      email: 'admin@test.com',
      passwordHash: await hashPassword('Password1'),
      roles: [adminRole!._id],
      emailVerified: true,
      isActive: true,
      preferredLanguage: 'en',
    });

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'admin@test.com',
      password: 'Password1',
    });

    const token = loginRes.body.data.tokens.accessToken;

    const res = await request(app)
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});
