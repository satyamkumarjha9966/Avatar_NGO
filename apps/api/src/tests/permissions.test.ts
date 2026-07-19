import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { PERMISSIONS, ROLE_PERMISSIONS } from '@avataar/shared-config';
import { PermissionModel } from '../modules/roles/permission.model.js';
import { RoleModel } from '../modules/roles/role.model.js';
import { UserModel } from '../modules/users/user.model.js';
import { hashPassword } from '../utils/crypto.js';

describe('Permissions', () => {
  const app = createApp();
  let donorToken = '';
  let adminToken = '';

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

    const donorRole = await RoleModel.findOne({ name: 'donor' });
    const adminRole = await RoleModel.findOne({ name: 'super_admin' });

    await UserModel.deleteMany({ email: { $in: ['perm-donor@test.com', 'perm-admin@test.com'] } });
    await UserModel.create([
      {
        name: 'Donor User', email: 'perm-donor@test.com',
        passwordHash: await hashPassword('Password1'),
        roles: [donorRole!._id], emailVerified: true, isActive: true, preferredLanguage: 'en',
      },
      {
        name: 'Admin User', email: 'perm-admin@test.com',
        passwordHash: await hashPassword('Password1'),
        roles: [adminRole!._id], emailVerified: true, isActive: true, preferredLanguage: 'en',
      },
    ]);

    const donorLogin = await request(app).post('/api/v1/auth/login').send({ email: 'perm-donor@test.com', password: 'Password1' });
    const adminLogin = await request(app).post('/api/v1/auth/login').send({ email: 'perm-admin@test.com', password: 'Password1' });
    donorToken = donorLogin.body.data.tokens.accessToken;
    adminToken = adminLogin.body.data.tokens.accessToken;
  });

  it('donor cannot access finance dashboard API', async () => {
    const res = await request(app).get('/api/v1/reports/dashboard').set('Authorization', `Bearer ${donorToken}`);
    expect(res.status).toBe(403);
  });

  it('admin can access finance funds API', async () => {
    const res = await request(app).get('/api/v1/finance/funds').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });

  it('all seeded roles reference valid permissions', () => {
    const portalRoles = new Set(['member', 'volunteer', 'donor', 'beneficiary']);
    for (const [role, perms] of Object.entries(ROLE_PERMISSIONS)) {
      for (const perm of perms) {
        expect(PERMISSIONS).toContain(perm);
      }
      if (!portalRoles.has(role)) {
        expect(perms.length).toBeGreaterThan(0);
      }
    }
  });
});
