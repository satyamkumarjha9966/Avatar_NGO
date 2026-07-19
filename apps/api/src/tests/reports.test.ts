import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { DonationModel } from '../modules/donations/donation.model.js';
import { MemberModel } from '../modules/membership/member.model.js';
import { AuditLogModel } from '../modules/audit/audit.model.js';
import { RoleModel } from '../modules/roles/role.model.js';
import { UserModel } from '../modules/users/user.model.js';
import { PermissionModel } from '../modules/roles/permission.model.js';
import { hashPassword } from '../utils/crypto.js';
import { PERMISSIONS, ROLE_PERMISSIONS } from '@avataar/shared-config';

describe('Reports API', () => {
  const app = createApp();
  let adminToken = '';
  let donorToken = '';
  let auditorToken = '';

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

    const adminRole = await RoleModel.findOne({ name: 'super_admin' });
    const donorRole = await RoleModel.findOne({ name: 'donor' });
    const auditorRole = await RoleModel.findOne({ name: 'auditor' });

    await UserModel.deleteMany({
      email: { $in: ['admin-reports@test.com', 'donor-reports@test.com', 'auditor-reports@test.com'] },
    });
    await UserModel.create({
      name: 'Reports Admin',
      email: 'admin-reports@test.com',
      passwordHash: await hashPassword('Password1'),
      roles: [adminRole!._id],
      emailVerified: true,
      isActive: true,
      preferredLanguage: 'en',
    });
    await UserModel.create({
      name: 'Donor User',
      email: 'donor-reports@test.com',
      passwordHash: await hashPassword('Password1'),
      roles: [donorRole!._id],
      emailVerified: true,
      isActive: true,
      preferredLanguage: 'en',
    });
    await UserModel.create({
      name: 'Auditor User',
      email: 'auditor-reports@test.com',
      passwordHash: await hashPassword('Password1'),
      roles: [auditorRole!._id],
      emailVerified: true,
      isActive: true,
      preferredLanguage: 'en',
    });

    const adminLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin-reports@test.com', password: 'Password1' });
    adminToken = adminLogin.body.data.tokens.accessToken;

    const donorLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'donor-reports@test.com', password: 'Password1' });
    donorToken = donorLogin.body.data.tokens.accessToken;

    const auditorLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'auditor-reports@test.com', password: 'Password1' });
    auditorToken = auditorLogin.body.data.tokens.accessToken;
  });

  beforeEach(async () => {
    await DonationModel.deleteMany({});
    await MemberModel.deleteMany({});
    await AuditLogModel.deleteMany({});
  });

  it('returns reports dashboard for authorized user', async () => {
    await DonationModel.create({
      donationNumber: 'DN-TEST-001',
      receiptNumber: 'RCP-001',
      status: 'successful',
      paymentMethod: 'cash',
      amountPaise: 500000,
      currency: 'INR',
      purpose: 'General Fund',
      donorDetails: { name: 'Test Donor', email: 'donor@test.com', mobile: '9876543210', country: 'IN' },
      isAnonymous: false,
      consentDonorWall: false,
      consentCommunication: false,
      taxReceiptRequested: false,
      refundedAmountPaise: 0,
      financialYear: '2025-26',
    });

    const res = await request(app)
      .get('/api/v1/reports/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.donations.totalDonations).toBe(1);
    expect(res.body.data.donations.totalAmountPaise).toBe(500000);
    expect(res.body.data.finance).toBeDefined();
    expect(res.body.data.generatedAt).toBeDefined();
  });

  it('denies reports dashboard without reports.view permission', async () => {
    const res = await request(app)
      .get('/api/v1/reports/dashboard')
      .set('Authorization', `Bearer ${donorToken}`);

    expect(res.status).toBe(403);
  });

  it('exports donations as CSV with reports.export permission', async () => {
    await DonationModel.create({
      donationNumber: 'DN-TEST-002',
      receiptNumber: 'RCP-002',
      status: 'successful',
      paymentMethod: 'upi',
      amountPaise: 100000,
      currency: 'INR',
      purpose: 'Education',
      donorDetails: { name: 'CSV Donor', email: 'csv@test.com', mobile: '9876543211', country: 'IN' },
      isAnonymous: false,
      consentDonorWall: false,
      consentCommunication: false,
      taxReceiptRequested: false,
      refundedAmountPaise: 0,
      financialYear: '2025-26',
    });

    const res = await request(app)
      .get('/api/v1/reports/export/donations')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/csv');
    expect(res.text).toContain('RCP-002');
    expect(res.text).toContain('CSV Donor');
  });

  it('generates PDF summary report', async () => {
    const res = await request(app)
      .get('/api/v1/reports/export/pdf')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('application/pdf');
    expect(res.body.length).toBeGreaterThan(100);
  });

  it('lists audit logs for auditor with audit.view permission', async () => {
    await AuditLogModel.create({
      action: 'donation.successful',
      entityType: 'Donation',
      entityId: '507f1f77bcf86cd799439011',
      actorEmail: 'admin-reports@test.com',
    });

    const res = await request(app)
      .get('/api/v1/audit')
      .set('Authorization', `Bearer ${auditorToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].action).toBe('donation.successful');
    expect(res.body.meta.total).toBe(1);
  });

  it('denies audit logs without audit.view permission', async () => {
    const res = await request(app)
      .get('/api/v1/audit')
      .set('Authorization', `Bearer ${donorToken}`);

    expect(res.status).toBe(403);
  });
});
