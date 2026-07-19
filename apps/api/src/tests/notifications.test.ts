import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { NotificationModel } from '../modules/notifications/notification.model.js';
import { NotificationPreferenceModel } from '../modules/notifications/notification-preference.model.js';
import { NotificationTemplateModel } from '../modules/notifications/notification-template.model.js';
import { RoleModel } from '../modules/roles/role.model.js';
import { UserModel } from '../modules/users/user.model.js';
import { PermissionModel } from '../modules/roles/permission.model.js';
import { hashPassword } from '../utils/crypto.js';
import { PERMISSIONS, ROLE_PERMISSIONS } from '@avataar/shared-config';
import { createNotification, seedNotificationTemplates } from '../modules/notifications/notification.service.js';

describe('Notifications API', () => {
  const app = createApp();
  let userToken = '';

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

    await seedNotificationTemplates();

    const memberRole = await RoleModel.findOne({ name: 'member' });
    await UserModel.deleteMany({ email: 'notif-user@test.com' });
    await UserModel.create({
      name: 'Notify User',
      email: 'notif-user@test.com',
      passwordHash: await hashPassword('Password1'),
      roles: [memberRole!._id],
      emailVerified: true,
      isActive: true,
      preferredLanguage: 'en',
    });

    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'notif-user@test.com', password: 'Password1' });
    userToken = login.body.data.tokens.accessToken;
  });

  beforeEach(async () => {
    await NotificationModel.deleteMany({});
    await NotificationPreferenceModel.deleteMany({});
  });

  it('creates and lists in-app notifications', async () => {
    const user = await UserModel.findOne({ email: 'notif-user@test.com' });
    await createNotification({
      userId: user!._id.toString(),
      title: 'Test Notification',
      body: 'Hello from Avataar',
      category: 'system',
      type: 'system.test',
    });

    const res = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].title).toBe('Test Notification');
    expect(res.body.data[0].status).toBe('sent');
  });

  it('returns unread count and marks notification as read', async () => {
    const user = await UserModel.findOne({ email: 'notif-user@test.com' });
    const notification = await createNotification({
      userId: user!._id.toString(),
      title: 'Unread Alert',
      body: 'Please read me',
      category: 'general',
      type: 'general.alert',
    });

    const countRes = await request(app)
      .get('/api/v1/notifications/unread-count')
      .set('Authorization', `Bearer ${userToken}`);
    expect(countRes.status).toBe(200);
    expect(countRes.body.data.count).toBe(1);

    const readRes = await request(app)
      .post(`/api/v1/notifications/${notification!.id}/read`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(readRes.status).toBe(200);
    expect(readRes.body.data.status).toBe('read');

    const afterCount = await request(app)
      .get('/api/v1/notifications/unread-count')
      .set('Authorization', `Bearer ${userToken}`);
    expect(afterCount.body.data.count).toBe(0);
  });

  it('updates notification preferences', async () => {
    const res = await request(app)
      .patch('/api/v1/notifications/preferences')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ emailEnabled: false, categoryPreferences: { donation: false } });

    expect(res.status).toBe(200);
    expect(res.body.data.emailEnabled).toBe(false);
    expect(res.body.data.categoryPreferences.donation).toBe(false);
  });

  it('seeds donation success template', async () => {
    const template = await NotificationTemplateModel.findOne({ key: 'donation.success' });
    expect(template).toBeTruthy();
    expect(template?.channels).toContain('email');
  });
});
