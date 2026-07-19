import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { RoleModel } from '../modules/roles/role.model.js';
import { UserModel } from '../modules/users/user.model.js';
import { PermissionModel } from '../modules/roles/permission.model.js';
import { VolunteerApplicationModel } from '../modules/volunteers/volunteer-application.model.js';
import { VolunteerModel } from '../modules/volunteers/volunteer.model.js';
import { VolunteerOpportunityModel } from '../modules/volunteers/volunteer-opportunity.model.js';
import { VolunteerAssignmentModel } from '../modules/volunteers/volunteer-assignment.model.js';
import { SequenceCounterModel } from '../modules/sequence/sequence-counter.model.js';
import { hashPassword } from '../utils/crypto.js';
import { PERMISSIONS, ROLE_PERMISSIONS } from '@avataar/shared-config';

describe('Volunteers API', () => {
  const app = createApp();
  let adminToken = '';
  let applicantToken = '';
  let coordinatorId = '';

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
    const volunteerRole = await RoleModel.findOne({ name: 'volunteer' });

    await UserModel.deleteMany({
      email: { $in: ['admin-vol@test.com', 'applicant-vol@test.com'] },
    });

    const coordinator = await UserModel.create({
      name: 'Volunteer Admin',
      email: 'admin-vol@test.com',
      passwordHash: await hashPassword('Password1'),
      roles: [adminRole!._id],
      emailVerified: true,
      isActive: true,
      preferredLanguage: 'en',
    });
    coordinatorId = coordinator._id.toString();

    await UserModel.create({
      name: 'Volunteer Applicant',
      email: 'applicant-vol@test.com',
      passwordHash: await hashPassword('Password1'),
      roles: [volunteerRole!._id],
      emailVerified: true,
      isActive: true,
      preferredLanguage: 'en',
    });

    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'admin-vol@test.com',
      password: 'Password1',
    });
    adminToken = adminLogin.body.data.tokens.accessToken;

    const applicantLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'applicant-vol@test.com',
      password: 'Password1',
    });
    applicantToken = applicantLogin.body.data.tokens.accessToken;
  });

  beforeEach(async () => {
    await VolunteerApplicationModel.deleteMany({});
    await VolunteerModel.deleteMany({});
    await VolunteerAssignmentModel.deleteMany({});
    await VolunteerOpportunityModel.deleteMany({});
    await SequenceCounterModel.deleteMany({});

    await VolunteerOpportunityModel.create({
      title: { en: 'Test Health Camp' },
      description: { en: 'Help at a health camp.' },
      location: 'Jaipur',
      startDate: new Date('2026-10-01'),
      endDate: new Date('2026-10-01'),
      slots: 10,
      assignedCount: 0,
      skillsRequired: ['communication'],
      status: 'open',
      createdBy: coordinatorId,
    });
  });

  const applicationPayload = {
    personalInfo: {
      fullName: 'Test Volunteer',
      dateOfBirth: '1995-06-15',
      gender: 'male',
      email: 'applicant-vol@test.com',
      mobile: '9876543210',
      address: '123 Test Street',
      city: 'Jaipur',
      state: 'Rajasthan',
      postalCode: '302001',
      preferredLanguage: 'en',
    },
    emergencyContact: { name: 'Emergency Contact', mobile: '9876543211', relation: 'Friend' },
    skills: ['communication', 'teaching'],
    availability: 'weekends',
    motivation: 'I want to contribute to community health and education programs.',
    consentGiven: true,
    declarationAccepted: true,
  };

  it('GET /api/v1/public/volunteer-opportunities returns open opportunities', async () => {
    const res = await request(app).get('/api/v1/public/volunteer-opportunities');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
  });

  it('POST /api/v1/volunteers/applications submits volunteer application', async () => {
    const res = await request(app)
      .post('/api/v1/volunteers/applications')
      .set('Authorization', `Bearer ${applicantToken}`)
      .send(applicationPayload);

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('submitted');
    expect(res.body.data.applicationNumber).toMatch(/^AVA-VAPP-/);
  });

  it('approves application and creates volunteer with ID prefix', async () => {
    const createRes = await request(app)
      .post('/api/v1/volunteers/applications')
      .set('Authorization', `Bearer ${applicantToken}`)
      .send(applicationPayload);
    const appId = createRes.body.data.id;

    await request(app)
      .post(`/api/v1/volunteers/applications/${appId}/review`)
      .set('Authorization', `Bearer ${adminToken}`);

    const approveRes = await request(app)
      .post(`/api/v1/volunteers/applications/${appId}/approve`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.volunteer.volunteerNumber).toMatch(/^AVA-VOL-/);
    expect(approveRes.body.data.application.status).toBe('approved');
  });

  it('POST /api/v1/volunteers/assignments assigns volunteer to opportunity', async () => {
    const createRes = await request(app)
      .post('/api/v1/volunteers/applications')
      .set('Authorization', `Bearer ${applicantToken}`)
      .send(applicationPayload);
    const appId = createRes.body.data.id;

    await request(app)
      .post(`/api/v1/volunteers/applications/${appId}/approve`)
      .set('Authorization', `Bearer ${adminToken}`);

    const volunteerId = (await VolunteerModel.findOne({}))!._id.toString();
    const opportunityId = (await VolunteerOpportunityModel.findOne({}))!._id.toString();

    const assignRes = await request(app)
      .post('/api/v1/volunteers/assignments')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ opportunityId, volunteerId });

    expect(assignRes.status).toBe(201);
    expect(assignRes.body.data.status).toBe('assigned');
  });
});
