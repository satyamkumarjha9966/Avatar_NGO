import { Router } from 'express';
import { financeController } from './finance.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';

const router = Router();
const canView = [authenticate, requirePermission('finance.view')] as const;
const canCreateExpense = [authenticate, requirePermission('expenses.create')] as const;
const canApproveExpense = [authenticate, requirePermission('expenses.approve')] as const;
const canManageBudgets = [authenticate, requirePermission('budgets.manage')] as const;
const canManageReconciliation = [authenticate, requirePermission('reconciliation.manage')] as const;

router.get('/overview', ...canView, (req, res, next) => financeController.overview(req, res).catch(next));

router.get('/funds', ...canView, (req, res, next) => financeController.listFunds(req, res).catch(next));
router.post('/funds', ...canView, (req, res, next) => financeController.createFund(req, res).catch(next));
router.patch('/funds/:id', ...canView, (req, res, next) => financeController.updateFund(req, res).catch(next));

router.get('/accounts', ...canView, (req, res, next) => financeController.listAccounts(req, res).catch(next));
router.post('/accounts', ...canView, (req, res, next) => financeController.createAccount(req, res).catch(next));
router.patch('/accounts/:id', ...canView, (req, res, next) => financeController.updateAccount(req, res).catch(next));

router.get('/budgets', ...canView, (req, res, next) => financeController.listBudgets(req, res).catch(next));
router.post('/budgets', ...canManageBudgets, (req, res, next) => financeController.createBudget(req, res).catch(next));
router.patch('/budgets/:id', ...canManageBudgets, (req, res, next) => financeController.updateBudget(req, res).catch(next));

router.get('/expenses', ...canView, (req, res, next) => financeController.listExpenses(req, res).catch(next));
router.post('/expenses', ...canCreateExpense, (req, res, next) => financeController.createExpense(req, res).catch(next));
router.patch('/expenses/:id', ...canCreateExpense, (req, res, next) => financeController.updateExpense(req, res).catch(next));
router.post('/expenses/:id/submit', ...canCreateExpense, (req, res, next) => financeController.submitExpense(req, res).catch(next));
router.post('/expenses/:id/approve', ...canApproveExpense, (req, res, next) => financeController.approveExpense(req, res).catch(next));
router.post('/expenses/:id/reject', ...canApproveExpense, (req, res, next) => financeController.rejectExpense(req, res).catch(next));
router.post('/expenses/:id/mark-paid', ...canApproveExpense, (req, res, next) => financeController.markExpensePaid(req, res).catch(next));

router.get('/vendors', ...canView, (req, res, next) => financeController.listVendors(req, res).catch(next));
router.post('/vendors', ...canView, (req, res, next) => financeController.createVendor(req, res).catch(next));
router.patch('/vendors/:id', ...canView, (req, res, next) => financeController.updateVendor(req, res).catch(next));

router.get('/grants', ...canView, (req, res, next) => financeController.listGrants(req, res).catch(next));
router.post('/grants', ...canView, (req, res, next) => financeController.createGrant(req, res).catch(next));
router.patch('/grants/:id', ...canView, (req, res, next) => financeController.updateGrant(req, res).catch(next));

router.get('/reconciliations', ...canView, (req, res, next) => financeController.listReconciliations(req, res).catch(next));
router.post('/reconciliations', ...canManageReconciliation, (req, res, next) => financeController.createReconciliation(req, res).catch(next));
router.patch('/reconciliations/:id', ...canManageReconciliation, (req, res, next) => financeController.updateReconciliation(req, res).catch(next));

export default router;
