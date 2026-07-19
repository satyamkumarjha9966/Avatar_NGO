import type { Request, Response } from 'express';
import { getRouteParam } from '../../utils/route-params.js';
import { sendSuccess } from '../../shared/response.js';
import {
  createFund, updateFund, listFunds,
  createAccount, updateAccount, listAccounts,
  createBudget, updateBudget, listBudgets,
  createExpense, updateExpense, listExpenses,
  submitExpense, approveExpense, rejectExpense, markExpensePaid,
  createVendor, updateVendor, listVendors,
  createGrant, updateGrant, listGrants,
  createReconciliation, updateReconciliation, listReconciliations,
  getFinanceOverview,
} from './finance.service.js';

export class FinanceController {
  async overview(_req: Request, res: Response) {
    const data = await getFinanceOverview();
    sendSuccess(res, data, 'Finance overview retrieved.');
  }

  async listFunds(req: Request, res: Response) {
    const result = await listFunds(req.query);
    sendSuccess(res, result.items, 'Funds retrieved.', 200, result.meta);
  }

  async createFund(req: Request, res: Response) {
    const fund = await createFund(req.body);
    sendSuccess(res, fund, 'Fund created.', 201);
  }

  async updateFund(req: Request, res: Response) {
    const fund = await updateFund(getRouteParam(req, 'id'), req.body);
    sendSuccess(res, fund, 'Fund updated.');
  }

  async listAccounts(req: Request, res: Response) {
    const result = await listAccounts(req.query);
    sendSuccess(res, result.items, 'Accounts retrieved.', 200, result.meta);
  }

  async createAccount(req: Request, res: Response) {
    const account = await createAccount(req.body);
    sendSuccess(res, account, 'Account created.', 201);
  }

  async updateAccount(req: Request, res: Response) {
    const account = await updateAccount(getRouteParam(req, 'id'), req.body);
    sendSuccess(res, account, 'Account updated.');
  }

  async listBudgets(req: Request, res: Response) {
    const result = await listBudgets(req.query);
    sendSuccess(res, result.items, 'Budgets retrieved.', 200, result.meta);
  }

  async createBudget(req: Request, res: Response) {
    const budget = await createBudget(req.body);
    sendSuccess(res, budget, 'Budget created.', 201);
  }

  async updateBudget(req: Request, res: Response) {
    const budget = await updateBudget(getRouteParam(req, 'id'), req.body);
    sendSuccess(res, budget, 'Budget updated.');
  }

  async listExpenses(req: Request, res: Response) {
    const result = await listExpenses(req.query);
    sendSuccess(res, result.items, 'Expenses retrieved.', 200, result.meta);
  }

  async createExpense(req: Request, res: Response) {
    const expense = await createExpense(req.body, req);
    sendSuccess(res, expense, 'Expense created.', 201);
  }

  async updateExpense(req: Request, res: Response) {
    const expense = await updateExpense(getRouteParam(req, 'id'), req.body);
    sendSuccess(res, expense, 'Expense updated.');
  }

  async submitExpense(req: Request, res: Response) {
    const expense = await submitExpense(getRouteParam(req, 'id'), req);
    sendSuccess(res, expense, 'Expense submitted.');
  }

  async approveExpense(req: Request, res: Response) {
    const expense = await approveExpense(getRouteParam(req, 'id'), req);
    sendSuccess(res, expense, 'Expense approved.');
  }

  async rejectExpense(req: Request, res: Response) {
    const expense = await rejectExpense(getRouteParam(req, 'id'), req.body, req);
    sendSuccess(res, expense, 'Expense rejected.');
  }

  async markExpensePaid(req: Request, res: Response) {
    const expense = await markExpensePaid(getRouteParam(req, 'id'), req);
    sendSuccess(res, expense, 'Expense marked as paid.');
  }

  async listVendors(req: Request, res: Response) {
    const result = await listVendors(req.query);
    sendSuccess(res, result.items, 'Vendors retrieved.', 200, result.meta);
  }

  async createVendor(req: Request, res: Response) {
    const vendor = await createVendor(req.body);
    sendSuccess(res, vendor, 'Vendor created.', 201);
  }

  async updateVendor(req: Request, res: Response) {
    const vendor = await updateVendor(getRouteParam(req, 'id'), req.body);
    sendSuccess(res, vendor, 'Vendor updated.');
  }

  async listGrants(req: Request, res: Response) {
    const result = await listGrants(req.query);
    sendSuccess(res, result.items, 'Grants retrieved.', 200, result.meta);
  }

  async createGrant(req: Request, res: Response) {
    const grant = await createGrant(req.body);
    sendSuccess(res, grant, 'Grant created.', 201);
  }

  async updateGrant(req: Request, res: Response) {
    const grant = await updateGrant(getRouteParam(req, 'id'), req.body);
    sendSuccess(res, grant, 'Grant updated.');
  }

  async listReconciliations(req: Request, res: Response) {
    const result = await listReconciliations(req.query);
    sendSuccess(res, result.items, 'Reconciliations retrieved.', 200, result.meta);
  }

  async createReconciliation(req: Request, res: Response) {
    const reconciliation = await createReconciliation(req.body);
    sendSuccess(res, reconciliation, 'Reconciliation created.', 201);
  }

  async updateReconciliation(req: Request, res: Response) {
    const reconciliation = await updateReconciliation(getRouteParam(req, 'id'), req.body);
    sendSuccess(res, reconciliation, 'Reconciliation updated.');
  }
}

export const financeController = new FinanceController();
