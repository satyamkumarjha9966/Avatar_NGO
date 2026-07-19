import { Types } from 'mongoose';
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { RoleModel } from '../modules/roles/role.model.js';
import { UserModel } from '../modules/users/user.model.js';
import { PermissionModel } from '../modules/roles/permission.model.js';
import { DonationModel } from '../modules/donations/donation.model.js';
import { DonationReceiptModel } from '../modules/donations/donation-receipt.model.js';
import { DonorProfileModel } from '../modules/donations/donor-profile.model.js';
import { SequenceCounterModel } from '../modules/sequence/sequence-counter.model.js';
import { hashPassword } from '../utils/crypto.js';
import { PERMISSIONS, ROLE_PERMISSIONS } from '@avataar/shared-config';
import { getOrganizationSettings } from '../modules/settings/settings.service.js';

describe('Donations API', () => {
  const app = createApp();
  let donorToken = '';
  let adminToken = '';
  let donorUserId = '';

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

    await UserModel.deleteMany({ email: { $in: ['donor-don@test.com', 'admin-don@test.com'] } });

    const donor = await UserModel.create({
      name: 'Test Donor',
      email: 'donor-don@test.com',
      passwordHash: await hashPassword('Password1'),
      roles: [donorRole!._id],
      emailVerified: true,
      isActive: true,
      preferredLanguage: 'en',
    });
    donorUserId = donor._id.toString();

    await UserModel.create({
      name: 'Admin Donor',
      email: 'admin-don@test.com',
      passwordHash: await hashPassword('Password1'),
      roles: [adminRole!._id],
      emailVerified: true,
      isActive: true,
      preferredLanguage: 'en',
    });

    const donorLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'donor-don@test.com',
      password: 'Password1',
    });
    donorToken = donorLogin.body.data.tokens.accessToken;

    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'admin-don@test.com',
      password: 'Password1',
    });
    adminToken = adminLogin.body.data.tokens.accessToken;

    await getOrganizationSettings();
  });

  beforeEach(async () => {
    await DonationModel.deleteMany({});
    await DonorProfileModel.deleteMany({});
    await DonationReceiptModel.deleteMany({});
    await SequenceCounterModel.deleteMany({});
  });

  it('POST /api/v1/donations creates a donation (guest)', async () => {
    const res = await request(app).post('/api/v1/donations').send({
      amountPaise: 100000,
      purpose: 'Education Programs',
      donorDetails: {
        name: 'Guest Donor',
        email: 'guest@test.com',
        mobile: '9876543210',
        country: 'IN',
      },
      isAnonymous: false,
      consentDonorWall: false,
      consentCommunication: true,
      taxReceiptRequested: true,
    });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('created');
    expect(res.body.data.donationNumber).toMatch(/^AVA-DON-/);
  });

  it('donation flow: create, pay, verify generates receipt', async () => {
    const createRes = await request(app)
      .post('/api/v1/donations')
      .set('Authorization', `Bearer ${donorToken}`)
      .send({
        amountPaise: 50000,
        purpose: 'General Fund',
        donorDetails: {
          name: 'Test Donor',
          email: 'donor-don@test.com',
          mobile: '9876543210',
          country: 'IN',
        },
        isAnonymous: false,
        consentDonorWall: false,
        consentCommunication: true,
        taxReceiptRequested: true,
      });

    const donationId = createRes.body.data.id;

    const orderRes = await request(app)
      .post(`/api/v1/donations/${donationId}/payment-order`)
      .set('Authorization', `Bearer ${donorToken}`);

    expect(orderRes.status).toBe(200);
    const { paymentId, orderId } = orderRes.body.data;
    const mockPaymentId = `pay_mock_${Date.now()}`;

    const verifyRes = await request(app)
      .post('/api/v1/payments/razorpay/verify')
      .set('Authorization', `Bearer ${donorToken}`)
      .send({
        paymentId,
        razorpayOrderId: orderId,
        razorpayPaymentId: mockPaymentId,
        razorpaySignature: `mock_${orderId}_${mockPaymentId}`,
      });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.donation.status).toBe('successful');
    expect(verifyRes.body.data.donation.receiptNumber).toMatch(/^AVA-DON-/);
  });

  it('POST /api/v1/donations/offline creates offline donation', async () => {
    const res = await request(app)
      .post('/api/v1/donations/offline')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        amountPaise: 25000,
        purpose: 'Healthcare Outreach',
        paymentMethod: 'cash',
        offlineReference: 'CASH-001',
        donorDetails: {
          name: 'Offline Donor',
          email: 'offline@test.com',
          mobile: '9876543211',
          country: 'IN',
        },
        isAnonymous: false,
        consentDonorWall: false,
        consentCommunication: true,
        taxReceiptRequested: false,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('successful');
    expect(res.body.data.paymentMethod).toBe('cash');
  });

  it('GET /api/v1/donations/me returns donor portal data', async () => {
    await DonationModel.create({
      donationNumber: 'AVA-DON-2026-000001',
      receiptNumber: 'AVA-DON-2026-000100',
      userId: new Types.ObjectId(donorUserId),
      status: 'successful',
      paymentMethod: 'razorpay',
      amountPaise: 50000,
      purpose: 'General Fund',
      donorDetails: { name: 'Test Donor', email: 'donor-don@test.com', mobile: '9876543210', country: 'IN' },
      isAnonymous: false,
      consentDonorWall: false,
      consentCommunication: true,
      taxReceiptRequested: true,
      paidAt: new Date(),
    });

    const res = await request(app)
      .get('/api/v1/donations/me')
      .set('Authorization', `Bearer ${donorToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.donations.length).toBe(1);
  });

  it('GET /api/v1/public/verify/donation/:receiptNumber verifies receipt', async () => {
    await DonationModel.create({
      donationNumber: 'AVA-DON-2026-000002',
      receiptNumber: 'AVA-DON-2026-000200',
      status: 'successful',
      paymentMethod: 'razorpay',
      amountPaise: 100000,
      purpose: 'Education',
      donorDetails: { name: 'Verify Donor', email: 'verify@test.com', mobile: '9876543212', country: 'IN' },
      isAnonymous: false,
      consentDonorWall: false,
      consentCommunication: true,
      taxReceiptRequested: true,
      paidAt: new Date(),
      financialYear: '2025-26',
    });

    const res = await request(app).get('/api/v1/public/verify/donation/AVA-DON-2026-000200');
    expect(res.status).toBe(200);
    expect(res.body.data.isValid).toBe(true);
    expect(res.body.data.donorName).toBe('Verify Donor');
  });
});
