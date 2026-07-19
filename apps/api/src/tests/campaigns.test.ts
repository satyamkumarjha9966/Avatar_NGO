import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { CrowdfundingCampaignModel } from '../modules/campaigns/campaign.model.js';
import { DonationModel } from '../modules/donations/donation.model.js';
import { RoleModel } from '../modules/roles/role.model.js';
import { UserModel } from '../modules/users/user.model.js';
import { PermissionModel } from '../modules/roles/permission.model.js';
import { hashPassword } from '../utils/crypto.js';
import { PERMISSIONS, ROLE_PERMISSIONS } from '@avataar/shared-config';

describe('Campaigns API', () => {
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
    await UserModel.deleteMany({ email: 'admin-camp@test.com' });
    await UserModel.create({
      name: 'Admin', email: 'admin-camp@test.com', passwordHash: await hashPassword('Password1'),
      roles: [adminRole!._id], emailVerified: true, isActive: true, preferredLanguage: 'en',
    });
    const login = await request(app).post('/api/v1/auth/login').send({ email: 'admin-camp@test.com', password: 'Password1' });
    adminToken = login.body.data.tokens.accessToken;
  });

  beforeEach(async () => {
    await CrowdfundingCampaignModel.deleteMany({});
    await DonationModel.deleteMany({});
  });

  it('creates and publishes a campaign', async () => {
    const createRes = await request(app).post('/api/v1/campaigns').set('Authorization', `Bearer ${adminToken}`).send({
      name: { en: 'Education Fund 2026' },
      slug: 'education-fund-2026',
      summary: { en: 'Help children get education' },
      story: { en: 'Full story about education campaign for underprivileged children.' },
      targetAmountPaise: 50000000,
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      isFeatured: true,
    });
    expect(createRes.status).toBe(201);

    const pubRes = await request(app).post(`/api/v1/campaigns/${createRes.body.data.id}/publish`).set('Authorization', `Bearer ${adminToken}`);
    expect(pubRes.status).toBe(200);
    expect(pubRes.body.data.status).toBe('published');
  });

  it('GET /public/campaigns/:slug returns campaign detail', async () => {
    await CrowdfundingCampaignModel.create({
      name: { en: 'Test Campaign' }, slug: 'test-campaign', summary: { en: 'Summary' }, story: { en: 'Story' },
      targetAmountPaise: 10000000, collectedAmountPaise: 2500000, donorCount: 5,
      startDate: new Date('2026-01-01'), endDate: new Date('2026-12-31'), status: 'published', isFeatured: true,
    });
    const res = await request(app).get('/api/v1/public/campaigns/test-campaign');
    expect(res.status).toBe(200);
    expect(res.body.data.progressPercent).toBe(25);
  });
});
