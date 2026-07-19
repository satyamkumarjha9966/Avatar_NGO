import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { RoleModel } from '../modules/roles/role.model.js';
import { UserModel } from '../modules/users/user.model.js';
import { PermissionModel } from '../modules/roles/permission.model.js';
import { MembershipPlanModel } from '../modules/membership/membership-plan.model.js';
import { MembershipApplicationModel } from '../modules/membership/membership-application.model.js';
import { MemberModel } from '../modules/membership/member.model.js';
import { SequenceCounterModel } from '../modules/sequence/sequence-counter.model.js';
import { hashPassword } from '../utils/crypto.js';
import { PERMISSIONS, ROLE_PERMISSIONS } from '@avataar/shared-config';
import { encrypt } from '../utils/encryption.js';

describe('Membership API', () => {
  const app = createApp();
  let adminToken = '';
  let userToken = '';
  let planId = '';
  let freePlanId = '';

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
    const memberRole = await RoleModel.findOne({ name: 'member' });

    await UserModel.deleteMany({ email: { $in: ['admin-mem@test.com', 'applicant@test.com'] } });

    await UserModel.create({
      name: 'Admin User',
      email: 'admin-mem@test.com',
      passwordHash: await hashPassword('Password1'),
      roles: [adminRole!._id],
      emailVerified: true,
      isActive: true,
      preferredLanguage: 'en',
    });

    await UserModel.create({
      name: 'Applicant User',
      email: 'applicant@test.com',
      passwordHash: await hashPassword('Password1'),
      roles: [memberRole!._id],
      emailVerified: true,
      isActive: true,
      preferredLanguage: 'en',
    });

    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'admin-mem@test.com',
      password: 'Password1',
    });
    adminToken = adminLogin.body.data.tokens.accessToken;

    const userLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'applicant@test.com',
      password: 'Password1',
    });
    userToken = userLogin.body.data.tokens.accessToken;
  });

  beforeEach(async () => {
    await MembershipApplicationModel.deleteMany({});
    await MemberModel.deleteMany({});
    await SequenceCounterModel.deleteMany({});
    await MembershipPlanModel.deleteMany({});

    const freePlan = await MembershipPlanModel.create({
      name: { en: 'Free Plan' },
      description: { en: 'Free membership' },
      slug: 'free-plan-test',
      planType: 'free',
      duration: 'annual',
      durationMonths: 12,
      feeAmountPaise: 0,
      benefits: { en: ['Newsletter'], hi: [] },
      isActive: true,
      sortOrder: 1,
    });
    freePlanId = freePlan._id.toString();

    const paidPlan = await MembershipPlanModel.create({
      name: { en: 'Paid Plan' },
      description: { en: 'Paid membership' },
      slug: 'paid-plan-test',
      planType: 'paid',
      duration: 'annual',
      durationMonths: 12,
      feeAmountPaise: 10000,
      benefits: { en: ['ID Card'], hi: [] },
      isActive: true,
      sortOrder: 2,
    });
    planId = paidPlan._id.toString();
  });

  it('GET /api/v1/public/membership-plans returns active plans', async () => {
    const res = await request(app).get('/api/v1/public/membership-plans');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(2);
  });

  it('POST /api/v1/membership-applications creates draft application', async () => {
    const res = await request(app)
      .post('/api/v1/membership-applications')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        planId: freePlanId,
        personalInfo: {
          fullName: 'Test Applicant',
          dateOfBirth: '1990-01-15',
          gender: 'male',
          email: 'applicant@test.com',
          mobile: '9876543210',
          address: '123 Test Street',
          city: 'Mumbai',
          state: 'Maharashtra',
          postalCode: '400001',
          preferredLanguage: 'en',
        },
        emergencyContact: { name: 'Emergency', mobile: '9876543211', relation: 'Spouse' },
        identityDocument: { type: 'aadhaar', number: '123456789012' },
        reasonForJoining: 'I want to support the NGO mission and volunteer.',
        consentGiven: true,
        declarationAccepted: true,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('draft');
    expect(res.body.data.applicationNumber).toMatch(/^AVA-APP-/);
  });

  it('membership workflow: submit, review, approve creates member with atomic ID', async () => {
    const createRes = await request(app)
      .post('/api/v1/membership-applications')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        planId: freePlanId,
        personalInfo: {
          fullName: 'Workflow User',
          dateOfBirth: '1985-06-20',
          gender: 'female',
          email: 'applicant@test.com',
          mobile: '9876543210',
          address: '456 Workflow Ave',
          city: 'Delhi',
          state: 'Delhi',
          postalCode: '110001',
          preferredLanguage: 'en',
        },
        emergencyContact: { name: 'Contact', mobile: '9876543212', relation: 'Parent' },
        identityDocument: { type: 'pan', number: 'ABCDE1234F' },
        reasonForJoining: 'Passionate about community development work.',
        consentGiven: true,
        declarationAccepted: true,
      });

    const appId = createRes.body.data.id;

    await request(app)
      .post(`/api/v1/membership-applications/${appId}/submit`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);

    await request(app)
      .post(`/api/v1/membership-applications/${appId}/review`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const approveRes = await request(app)
      .post(`/api/v1/membership-applications/${appId}/approve`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.member.memberNumber).toMatch(/^AVA-MEM-\d{4}-\d{6}$/);
    expect(approveRes.body.data.member.certificateNumber).toMatch(/^AVA-CERT-/);

    const memberRes = await request(app)
      .get('/api/v1/members/me')
      .set('Authorization', `Bearer ${userToken}`);

    expect(memberRes.status).toBe(200);
    expect(memberRes.body.data.member.memberNumber).toBe(approveRes.body.data.member.memberNumber);
  });

  it('generates unique sequential member numbers', async () => {
    const { generateMemberNumber } = await import('../modules/sequence/sequence.service.js');
    const id1 = await generateMemberNumber('AVA-MEM');
    const id2 = await generateMemberNumber('AVA-MEM');
    expect(id1).not.toBe(id2);
    const num1 = parseInt(id1.split('-').pop()!, 10);
    const num2 = parseInt(id2.split('-').pop()!, 10);
    expect(num2).toBe(num1 + 1);
  });

  it('GET /api/v1/public/verify/member/:code verifies member', async () => {
    const member = await MemberModel.create({
      memberNumber: 'AVA-MEM-2026-000099',
      userId: (await UserModel.findOne({ email: 'applicant@test.com' }))!._id,
      applicationId: (await MembershipApplicationModel.create({
        applicationNumber: 'AVA-APP-2026-000099',
        planId: freePlanId,
        status: 'approved',
        personalInfo: {
          fullName: 'Verify Test',
          dateOfBirth: new Date('1990-01-01'),
          gender: 'male',
          email: 'applicant@test.com',
          mobile: '9876543210',
          address: 'Test',
          city: 'Test',
          state: 'Test',
          postalCode: '400001',
          preferredLanguage: 'en',
        },
        emergencyContact: { name: 'E', mobile: '9876543210', relation: 'Self' },
        identityDocument: { type: 'aadhaar', numberEncrypted: encrypt('1234') },
        reasonForJoining: 'Test reason for verification endpoint.',
        consentGiven: true,
        declarationAccepted: true,
        statusHistory: [],
      }))._id,
      planId: freePlanId,
      planSnapshot: {
        name: { en: 'Free Plan' },
        planType: 'free',
        duration: 'annual',
        feeAmountPaise: 0,
      },
      status: 'active',
      personalInfo: {
        fullName: 'Verify Test',
        dateOfBirth: new Date('1990-01-01'),
        gender: 'male',
        email: 'applicant@test.com',
        mobile: '9876543210',
        address: 'Test',
        city: 'Test',
        state: 'Test',
        postalCode: '400001',
        preferredLanguage: 'en',
      },
      verificationCode: 'test-verify-code-123',
      certificateNumber: 'AVA-CERT-2026-000099',
      joinedAt: new Date(),
      expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      statusHistory: [],
    });

    const res = await request(app).get(`/api/v1/public/verify/member/${member.verificationCode}`);
    expect(res.status).toBe(200);
    expect(res.body.data.isValid).toBe(true);
    expect(res.body.data.fullName).toBe('Verify Test');
    expect(res.body.data.memberNumber).not.toContain('email');
  });

  it('paid plan approval sets payment_pending status', async () => {
    const createRes = await request(app)
      .post('/api/v1/membership-applications')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        planId,
        personalInfo: {
          fullName: 'Paid Applicant',
          dateOfBirth: '1992-03-10',
          gender: 'male',
          email: 'applicant@test.com',
          mobile: '9876543210',
          address: '789 Paid St',
          city: 'Pune',
          state: 'Maharashtra',
          postalCode: '411001',
          preferredLanguage: 'en',
        },
        emergencyContact: { name: 'EC', mobile: '9876543213', relation: 'Friend' },
        identityDocument: { type: 'aadhaar', number: '987654321098' },
        reasonForJoining: 'Want to contribute financially to the organization.',
        consentGiven: true,
        declarationAccepted: true,
      });

    const appId = createRes.body.data.id;
    await request(app).post(`/api/v1/membership-applications/${appId}/submit`).set('Authorization', `Bearer ${userToken}`);
    await request(app).post(`/api/v1/membership-applications/${appId}/review`).set('Authorization', `Bearer ${adminToken}`);

    const approveRes = await request(app)
      .post(`/api/v1/membership-applications/${appId}/approve`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.status).toBe('payment_pending');
  });
});
