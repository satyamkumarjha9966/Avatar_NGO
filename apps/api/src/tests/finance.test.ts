import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { FundModel } from '../modules/finance/fund.model.js';
import { AccountModel } from '../modules/finance/account.model.js';
import { BudgetModel } from '../modules/finance/budget.model.js';
import { ExpenseModel } from '../modules/finance/expense.model.js';
import { RoleModel } from '../modules/roles/role.model.js';
import { UserModel } from '../modules/users/user.model.js';
import { PermissionModel } from '../modules/roles/permission.model.js';
import { hashPassword } from '../utils/crypto.js';
import { PERMISSIONS, ROLE_PERMISSIONS } from '@avataar/shared-config';

describe('Finance API', () => {
  const app = createApp();
  let adminToken = '';
  let donorToken = '';
  let fundId = '';

  beforeAll(async () => {
    for (const key of PERMISSIONS) {
      await PermissionModel.findOneAndUpdate({ key }, { key, name: key, category: 'Test', isSystem: true }, { upsert: true });
    }
    for (const [name, permissions] of Object.entries(ROLE_PERMISSIONS)) {
      await RoleModel.findOneAndUpdate({ name }, { name, displayName: name, permissions: [...permissions], isSystem: true, isActive: true }, { upsert: true });
    }

    const adminRole = await RoleModel.findOne({ name: 'super_admin' });
    const donorRole = await RoleModel.findOne({ name: 'donor' });

    await UserModel.deleteMany({ email: { $in: ['admin-finance@test.com', 'donor-finance@test.com'] } });
    await UserModel.create({
      name: 'Finance Admin', email: 'admin-finance@test.com', passwordHash: await hashPassword('Password1'),
      roles: [adminRole!._id], emailVerified: true, isActive: true, preferredLanguage: 'en',
    });
    await UserModel.create({
      name: 'Donor User', email: 'donor-finance@test.com', passwordHash: await hashPassword('Password1'),
      roles: [donorRole!._id], emailVerified: true, isActive: true, preferredLanguage: 'en',
    });

    const adminLogin = await request(app).post('/api/v1/auth/login').send({ email: 'admin-finance@test.com', password: 'Password1' });
    adminToken = adminLogin.body.data.tokens.accessToken;

    const donorLogin = await request(app).post('/api/v1/auth/login').send({ email: 'donor-finance@test.com', password: 'Password1' });
    donorToken = donorLogin.body.data.tokens.accessToken;
  });

  beforeEach(async () => {
    await ExpenseModel.deleteMany({});
    await BudgetModel.deleteMany({});
    await AccountModel.deleteMany({});
    await FundModel.deleteMany({});
    fundId = '';
  });

  it('creates a fund and account', async () => {
    const fundRes = await request(app).post('/api/v1/finance/funds').set('Authorization', `Bearer ${adminToken}`).send({
      name: 'Test Fund',
      fundType: 'unrestricted',
      balancePaise: 100000000,
    });
    expect(fundRes.status).toBe(201);
    fundId = fundRes.body.data.id;

    const accountRes = await request(app).post('/api/v1/finance/accounts').set('Authorization', `Bearer ${adminToken}`).send({
      accountNumber: '1234567890',
      bankName: 'Test Bank',
      accountName: 'Test Account',
      accountType: 'current',
      fundId,
      balancePaise: 50000000,
    });
    expect(accountRes.status).toBe(201);
    expect(accountRes.body.data.fundId).toBe(fundId);
  });

  it('runs expense approval workflow: draft → submitted → approved → paid', async () => {
    const fundRes = await request(app).post('/api/v1/finance/funds').set('Authorization', `Bearer ${adminToken}`).send({
      name: 'Workflow Fund', fundType: 'unrestricted', balancePaise: 10000000,
    });
    fundId = fundRes.body.data.id;

    const budgetRes = await request(app).post('/api/v1/finance/budgets').set('Authorization', `Bearer ${adminToken}`).send({
      name: 'Ops Budget', fundId, category: 'Operations', allocatedAmountPaise: 5000000, financialYear: '2025-26', status: 'active',
    });
    const budgetId = budgetRes.body.data.id;

    const createRes = await request(app).post('/api/v1/finance/expenses').set('Authorization', `Bearer ${adminToken}`).send({
      title: 'Office Supplies', amountPaise: 250000, category: 'Operations', fundId, budgetId,
    });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.status).toBe('draft');
    const expenseId = createRes.body.data.id;

    const submitRes = await request(app).post(`/api/v1/finance/expenses/${expenseId}/submit`).set('Authorization', `Bearer ${adminToken}`);
    expect(submitRes.status).toBe(200);
    expect(submitRes.body.data.status).toBe('submitted');

    const approveRes = await request(app).post(`/api/v1/finance/expenses/${expenseId}/approve`).set('Authorization', `Bearer ${adminToken}`);
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.status).toBe('approved');

    const paidRes = await request(app).post(`/api/v1/finance/expenses/${expenseId}/mark-paid`).set('Authorization', `Bearer ${adminToken}`);
    expect(paidRes.status).toBe(200);
    expect(paidRes.body.data.status).toBe('paid');
    expect(paidRes.body.data.paidAt).toBeTruthy();
  });

  it('returns finance overview and denies access without permission', async () => {
    const overviewRes = await request(app).get('/api/v1/finance/overview').set('Authorization', `Bearer ${adminToken}`);
    expect(overviewRes.status).toBe(200);
    expect(overviewRes.body.data).toHaveProperty('totalFundBalancePaise');

    const deniedRes = await request(app).get('/api/v1/finance/overview').set('Authorization', `Bearer ${donorToken}`);
    expect(deniedRes.status).toBe(403);
  });
});
