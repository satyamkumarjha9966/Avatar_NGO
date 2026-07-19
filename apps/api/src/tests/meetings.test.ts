import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { MeetingModel } from '../modules/meetings/meeting.model.js';
import { MeetingAgendaModel } from '../modules/meetings/meeting-agenda.model.js';
import { MeetingDecisionModel } from '../modules/meetings/meeting-decision.model.js';
import { GovernanceDocumentModel } from '../modules/meetings/governance-document.model.js';
import { RoleModel } from '../modules/roles/role.model.js';
import { UserModel } from '../modules/users/user.model.js';
import { PermissionModel } from '../modules/roles/permission.model.js';
import { hashPassword } from '../utils/crypto.js';
import { PERMISSIONS, ROLE_PERMISSIONS } from '@avataar/shared-config';

describe('Meetings API', () => {
  const app = createApp();
  let adminToken = '';
  let auditorToken = '';

  beforeAll(async () => {
    for (const key of PERMISSIONS) {
      await PermissionModel.findOneAndUpdate({ key }, { key, name: key, category: 'Test', isSystem: true }, { upsert: true });
    }
    for (const [name, permissions] of Object.entries(ROLE_PERMISSIONS)) {
      await RoleModel.findOneAndUpdate({ name }, { name, displayName: name, permissions: [...permissions], isSystem: true, isActive: true }, { upsert: true });
    }

    const adminRole = await RoleModel.findOne({ name: 'super_admin' });
    const auditorRole = await RoleModel.findOne({ name: 'auditor' });

    await UserModel.deleteMany({ email: { $in: ['admin-meetings@test.com', 'auditor-meetings@test.com'] } });
    await UserModel.create({
      name: 'Meetings Admin', email: 'admin-meetings@test.com', passwordHash: await hashPassword('Password1'),
      roles: [adminRole!._id], emailVerified: true, isActive: true, preferredLanguage: 'en',
    });
    await UserModel.create({
      name: 'Auditor User', email: 'auditor-meetings@test.com', passwordHash: await hashPassword('Password1'),
      roles: [auditorRole!._id], emailVerified: true, isActive: true, preferredLanguage: 'en',
    });

    const adminLogin = await request(app).post('/api/v1/auth/login').send({ email: 'admin-meetings@test.com', password: 'Password1' });
    adminToken = adminLogin.body.data.tokens.accessToken;

    const auditorLogin = await request(app).post('/api/v1/auth/login').send({ email: 'auditor-meetings@test.com', password: 'Password1' });
    auditorToken = auditorLogin.body.data.tokens.accessToken;
  });

  beforeEach(async () => {
    await GovernanceDocumentModel.deleteMany({});
    await MeetingDecisionModel.deleteMany({});
    await MeetingAgendaModel.deleteMany({});
    await MeetingModel.deleteMany({});
  });

  it('creates a meeting with agenda items', async () => {
    const meetingRes = await request(app).post('/api/v1/meetings').set('Authorization', `Bearer ${adminToken}`).send({
      title: 'Annual General Meeting 2026',
      date: '2026-06-01T10:00:00.000Z',
      location: 'Jaipur',
      status: 'scheduled',
      attendees: [{ name: 'Rajesh Kumar', role: 'Chair' }],
    });
    expect(meetingRes.status).toBe(201);
    expect(meetingRes.body.data.title).toBe('Annual General Meeting 2026');
    const meetingId = meetingRes.body.data.id;

    const agendaRes = await request(app).post(`/api/v1/meetings/${meetingId}/agenda`).set('Authorization', `Bearer ${adminToken}`).send({
      title: 'Opening Remarks',
      sortOrder: 1,
      durationMinutes: 15,
    });
    expect(agendaRes.status).toBe(201);
    expect(agendaRes.body.data.meetingId).toBe(meetingId);

    const detailRes = await request(app).get(`/api/v1/meetings/${meetingId}`).set('Authorization', `Bearer ${adminToken}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.agenda).toHaveLength(1);
  });

  it('records a decision for a meeting', async () => {
    const meetingRes = await request(app).post('/api/v1/meetings').set('Authorization', `Bearer ${adminToken}`).send({
      title: 'Governance Review',
      date: '2026-05-10T14:00:00.000Z',
      status: 'completed',
    });
    const meetingId = meetingRes.body.data.id;

    const decisionRes = await request(app).post(`/api/v1/meetings/${meetingId}/decisions`).set('Authorization', `Bearer ${adminToken}`).send({
      title: 'Approve FY 2025-26 Annual Report',
      status: 'approved',
    });
    expect(decisionRes.status).toBe(201);
    expect(decisionRes.body.data.status).toBe('approved');
  });

  it('denies auditor access to restricted meetings', async () => {
    const restrictedRes = await request(app).post('/api/v1/meetings').set('Authorization', `Bearer ${adminToken}`).send({
      title: 'Executive Session',
      date: '2026-07-01T10:00:00.000Z',
      isRestricted: true,
    });
    expect(restrictedRes.status).toBe(201);
    const meetingId = restrictedRes.body.data.id;

    const auditorList = await request(app).get('/api/v1/meetings').set('Authorization', `Bearer ${auditorToken}`);
    expect(auditorList.status).toBe(200);
    expect(auditorList.body.data).toHaveLength(0);

    const auditorGet = await request(app).get(`/api/v1/meetings/${meetingId}`).set('Authorization', `Bearer ${auditorToken}`);
    expect(auditorGet.status).toBe(403);
  });

  it('creates and lists governance documents', async () => {
    const docRes = await request(app).post('/api/v1/meetings/documents').set('Authorization', `Bearer ${adminToken}`).send({
      title: 'Board Charter 2026',
      documentType: 'policy',
      fileName: 'board-charter.pdf',
      isRestricted: false,
    });
    expect(docRes.status).toBe(201);

    const listRes = await request(app).get('/api/v1/meetings/documents').set('Authorization', `Bearer ${adminToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.length).toBeGreaterThanOrEqual(1);
  });
});
