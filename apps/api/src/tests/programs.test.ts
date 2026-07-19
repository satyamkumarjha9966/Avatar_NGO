import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { ProgramModel } from '../modules/programs/program.model.js';
import { ProjectModel } from '../modules/programs/project.model.js';
import { BeneficiaryModel } from '../modules/programs/beneficiary.model.js';
import { AssistanceRecordModel } from '../modules/programs/assistance-record.model.js';
import { RoleModel } from '../modules/roles/role.model.js';
import { UserModel } from '../modules/users/user.model.js';
import { PermissionModel } from '../modules/roles/permission.model.js';
import { hashPassword } from '../utils/crypto.js';
import { PERMISSIONS, ROLE_PERMISSIONS } from '@avataar/shared-config';

describe('Programs API', () => {
  const app = createApp();
  let adminToken = '';

  beforeAll(async () => {
    for (const key of PERMISSIONS) {
      await PermissionModel.findOneAndUpdate({ key }, { key, name: key, category: 'Test', isSystem: true }, { upsert: true });
    }
    for (const [name, permissions] of Object.entries(ROLE_PERMISSIONS)) {
      await RoleModel.findOneAndUpdate({ name }, { name, displayName: name, permissions: [...permissions], isSystem: true, isActive: true }, { upsert: true });
    }
    const adminRole = await RoleModel.findOne({ name: 'super_admin' });
    await UserModel.deleteMany({ email: 'admin-prog@test.com' });
    await UserModel.create({
      name: 'Admin', email: 'admin-prog@test.com', passwordHash: await hashPassword('Password1'),
      roles: [adminRole!._id], emailVerified: true, isActive: true, preferredLanguage: 'en',
    });
    const login = await request(app).post('/api/v1/auth/login').send({ email: 'admin-prog@test.com', password: 'Password1' });
    adminToken = login.body.data.tokens.accessToken;
  });

  beforeEach(async () => {
    await AssistanceRecordModel.deleteMany({});
    await BeneficiaryModel.deleteMany({});
    await ProjectModel.deleteMany({});
    await ProgramModel.deleteMany({});
  });

  it('creates and publishes a program', async () => {
    const createRes = await request(app).post('/api/v1/programs').set('Authorization', `Bearer ${adminToken}`).send({
      name: { en: 'Education for All' },
      slug: 'education-for-all',
      summary: { en: 'Quality education for underprivileged children' },
      description: { en: '<p>Our flagship education program.</p>' },
      isFeatured: true,
    });
    expect(createRes.status).toBe(201);

    const pubRes = await request(app).post(`/api/v1/programs/${createRes.body.data.id}/publish`).set('Authorization', `Bearer ${adminToken}`);
    expect(pubRes.status).toBe(200);
    expect(pubRes.body.data.status).toBe('published');
  });

  it('GET /public/programs returns only published programs', async () => {
    await ProgramModel.create({
      name: { en: 'Published Program' }, slug: 'published-program',
      summary: { en: 'Summary' }, description: { en: 'Description' },
      status: 'published', isFeatured: true,
    });
    await ProgramModel.create({
      name: { en: 'Draft Program' }, slug: 'draft-program',
      summary: { en: 'Summary' }, description: { en: 'Description' },
      status: 'draft',
    });

    const res = await request(app).get('/api/v1/public/programs');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].slug).toBe('published-program');
  });

  it('creates beneficiary with masked sensitive fields', async () => {
    const createRes = await request(app).post('/api/v1/beneficiaries').set('Authorization', `Bearer ${adminToken}`).send({
      fullName: 'Ravi Kumar',
      aadhaar: '123456789012',
      bankAccount: '1234567890',
      status: 'active',
    });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.aadhaarMasked).toBe('****');
    expect(createRes.body.data.bankAccountMasked).toBe('****');

    const stored = await BeneficiaryModel.findById(createRes.body.data.id).select('+aadhaarEncrypted +bankAccountEncrypted');
    expect(stored?.aadhaarEncrypted).toBeTruthy();
    expect(stored?.aadhaarEncrypted).not.toBe('123456789012');
  });

  it('creates project under a program', async () => {
    const program = await ProgramModel.create({
      name: { en: 'Health Program' }, slug: 'health-program',
      summary: { en: 'Summary' }, description: { en: 'Description' },
    });

    const res = await request(app).post(`/api/v1/programs/${program._id}/projects`).set('Authorization', `Bearer ${adminToken}`).send({
      name: { en: 'Mobile Health Camp' },
      description: { en: '<p>Monthly health camps.</p>' },
      status: 'in_progress',
    });
    expect(res.status).toBe(201);
    expect(res.body.data.programId).toBe(program._id.toString());
  });
});
