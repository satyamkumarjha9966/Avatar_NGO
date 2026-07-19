import type { Request } from 'express';
import { Types } from 'mongoose';
import {
  createFundSchema, updateFundSchema,
  createAccountSchema, updateAccountSchema,
  createBudgetSchema, updateBudgetSchema,
  createExpenseSchema, updateExpenseSchema, rejectExpenseSchema,
  createVendorSchema, updateVendorSchema,
  createGrantSchema, updateGrantSchema,
  createBankReconciliationSchema, updateBankReconciliationSchema,
  financePaginationSchema,
} from '@avataar/shared-validation';
import type {
  Fund, Account, Budget, Expense, Vendor, Grant, BankReconciliation, FinanceOverview,
} from '@avataar/shared-types';
import { AppError } from '../../middleware/error-handler.js';
import { buildPaginationMeta } from '../../shared/mappers.js';
import { getFinancialYear } from '../donations/donation.mappers.js';
import { generateExpenseNumber, generateGrantNumber } from '../sequence/sequence.service.js';
import { FundModel } from './fund.model.js';
import { AccountModel } from './account.model.js';
import { BudgetModel } from './budget.model.js';
import { ExpenseModel } from './expense.model.js';
import { VendorModel } from './vendor.model.js';
import { GrantModel } from './grant.model.js';
import { BankReconciliationModel } from './bank-reconciliation.model.js';

function toFundDto(doc: InstanceType<typeof FundModel>): Fund {
  return {
    id: doc._id.toString(),
    name: doc.name,
    description: doc.description,
    fundType: doc.fundType,
    balancePaise: doc.balancePaise,
    currency: doc.currency,
    isActive: doc.isActive,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function toAccountDto(doc: InstanceType<typeof AccountModel>): Account {
  return {
    id: doc._id.toString(),
    accountNumber: doc.accountNumber,
    bankName: doc.bankName,
    accountName: doc.accountName,
    accountType: doc.accountType,
    fundId: doc.fundId.toString(),
    balancePaise: doc.balancePaise,
    isActive: doc.isActive,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function toBudgetDto(doc: InstanceType<typeof BudgetModel>): Budget {
  return {
    id: doc._id.toString(),
    name: doc.name,
    fundId: doc.fundId.toString(),
    category: doc.category,
    allocatedAmountPaise: doc.allocatedAmountPaise,
    spentAmountPaise: doc.spentAmountPaise,
    financialYear: doc.financialYear,
    status: doc.status,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function toExpenseDto(doc: InstanceType<typeof ExpenseModel>): Expense {
  return {
    id: doc._id.toString(),
    expenseNumber: doc.expenseNumber,
    title: doc.title,
    description: doc.description,
    amountPaise: doc.amountPaise,
    category: doc.category,
    fundId: doc.fundId.toString(),
    accountId: doc.accountId?.toString(),
    budgetId: doc.budgetId?.toString(),
    vendorId: doc.vendorId?.toString(),
    status: doc.status,
    submittedBy: doc.submittedBy?.toString(),
    approvedBy: doc.approvedBy?.toString(),
    paidAt: doc.paidAt?.toISOString(),
    financialYear: doc.financialYear,
    notes: doc.notes,
    rejectionReason: doc.rejectionReason,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function toVendorDto(doc: InstanceType<typeof VendorModel>): Vendor {
  return {
    id: doc._id.toString(),
    name: doc.name,
    contactPerson: doc.contactPerson,
    email: doc.email,
    phone: doc.phone,
    pan: doc.pan,
    gstin: doc.gstin,
    address: doc.address,
    isActive: doc.isActive,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function toGrantDto(doc: InstanceType<typeof GrantModel>): Grant {
  return {
    id: doc._id.toString(),
    grantNumber: doc.grantNumber,
    name: doc.name,
    donorOrganization: doc.donorOrganization,
    amountPaise: doc.amountPaise,
    receivedAmountPaise: doc.receivedAmountPaise,
    fundId: doc.fundId.toString(),
    status: doc.status,
    startDate: doc.startDate.toISOString(),
    endDate: doc.endDate?.toISOString(),
    conditions: doc.conditions,
    financialYear: doc.financialYear,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function toReconciliationDto(doc: InstanceType<typeof BankReconciliationModel>): BankReconciliation {
  return {
    id: doc._id.toString(),
    accountId: doc.accountId.toString(),
    statementDate: doc.statementDate.toISOString(),
    bankBalancePaise: doc.bankBalancePaise,
    bookBalancePaise: doc.bookBalancePaise,
    reconciledBalancePaise: doc.reconciledBalancePaise,
    status: doc.status,
    entries: doc.entries.map((e) => ({
      date: e.date.toISOString(),
      description: e.description,
      amountPaise: e.amountPaise,
      type: e.type,
      matched: e.matched,
    })),
    notes: doc.notes,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

async function ensureFundExists(fundId: string) {
  const fund = await FundModel.findById(fundId);
  if (!fund) throw new AppError(404, 'Fund not found.', 'NOT_FOUND');
  return fund;
}

// --- Funds ---

export async function createFund(input: unknown) {
  const data = createFundSchema.parse(input);
  const fund = await FundModel.create(data);
  return toFundDto(fund);
}

export async function updateFund(id: string, input: unknown) {
  const data = updateFundSchema.parse(input);
  const fund = await FundModel.findById(id);
  if (!fund) throw new AppError(404, 'Fund not found.', 'NOT_FOUND');
  Object.assign(fund, data);
  await fund.save();
  return toFundDto(fund);
}

export async function listFunds(query: unknown) {
  const { page, limit, search } = financePaginationSchema.parse(query);
  const filter: Record<string, unknown> = {};
  if (search) filter.name = { $regex: search, $options: 'i' };

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    FundModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    FundModel.countDocuments(filter),
  ]);
  return { items: items.map(toFundDto), meta: buildPaginationMeta(page, limit, total) };
}

// --- Accounts ---

export async function createAccount(input: unknown) {
  const data = createAccountSchema.parse(input);
  await ensureFundExists(data.fundId);
  const account = await AccountModel.create({ ...data, fundId: new Types.ObjectId(data.fundId) });
  return toAccountDto(account);
}

export async function updateAccount(id: string, input: unknown) {
  const data = updateAccountSchema.parse(input);
  const account = await AccountModel.findById(id);
  if (!account) throw new AppError(404, 'Account not found.', 'NOT_FOUND');
  if (data.fundId) await ensureFundExists(data.fundId);
  Object.assign(account, data);
  if (data.fundId) account.fundId = new Types.ObjectId(data.fundId);
  await account.save();
  return toAccountDto(account);
}

export async function listAccounts(query: unknown) {
  const { page, limit, fundId } = financePaginationSchema.parse(query);
  const filter: Record<string, unknown> = {};
  if (fundId) filter.fundId = new Types.ObjectId(fundId);

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    AccountModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    AccountModel.countDocuments(filter),
  ]);
  return { items: items.map(toAccountDto), meta: buildPaginationMeta(page, limit, total) };
}

// --- Budgets ---

export async function createBudget(input: unknown) {
  const data = createBudgetSchema.parse(input);
  await ensureFundExists(data.fundId);
  const budget = await BudgetModel.create({ ...data, fundId: new Types.ObjectId(data.fundId) });
  return toBudgetDto(budget);
}

export async function updateBudget(id: string, input: unknown) {
  const data = updateBudgetSchema.parse(input);
  const budget = await BudgetModel.findById(id);
  if (!budget) throw new AppError(404, 'Budget not found.', 'NOT_FOUND');
  if (data.fundId) await ensureFundExists(data.fundId);
  Object.assign(budget, data);
  if (data.fundId) budget.fundId = new Types.ObjectId(data.fundId);
  await budget.save();
  return toBudgetDto(budget);
}

export async function listBudgets(query: unknown) {
  const { page, limit, status, fundId, financialYear } = financePaginationSchema.parse(query);
  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;
  if (fundId) filter.fundId = new Types.ObjectId(fundId);
  if (financialYear) filter.financialYear = financialYear;

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    BudgetModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    BudgetModel.countDocuments(filter),
  ]);
  return { items: items.map(toBudgetDto), meta: buildPaginationMeta(page, limit, total) };
}

// --- Expenses ---

export async function createExpense(input: unknown, req: Request) {
  const data = createExpenseSchema.parse(input);
  await ensureFundExists(data.fundId);
  const expenseNumber = await generateExpenseNumber();
  const expense = await ExpenseModel.create({
    ...data,
    expenseNumber,
    fundId: new Types.ObjectId(data.fundId),
    accountId: data.accountId ? new Types.ObjectId(data.accountId) : undefined,
    budgetId: data.budgetId ? new Types.ObjectId(data.budgetId) : undefined,
    vendorId: data.vendorId ? new Types.ObjectId(data.vendorId) : undefined,
    financialYear: getFinancialYear(),
    status: 'draft',
    submittedBy: req.user?.id ? new Types.ObjectId(req.user.id) : undefined,
  });
  return toExpenseDto(expense);
}

export async function updateExpense(id: string, input: unknown) {
  const data = updateExpenseSchema.parse(input);
  const expense = await ExpenseModel.findById(id);
  if (!expense) throw new AppError(404, 'Expense not found.', 'NOT_FOUND');
  if (expense.status !== 'draft') {
    throw new AppError(400, 'Only draft expenses can be updated.', 'INVALID_STATUS');
  }
  if (data.fundId) await ensureFundExists(data.fundId);
  Object.assign(expense, data);
  if (data.fundId) expense.fundId = new Types.ObjectId(data.fundId);
  if (data.accountId) expense.accountId = new Types.ObjectId(data.accountId);
  if (data.budgetId) expense.budgetId = new Types.ObjectId(data.budgetId);
  if (data.vendorId) expense.vendorId = new Types.ObjectId(data.vendorId);
  await expense.save();
  return toExpenseDto(expense);
}

export async function listExpenses(query: unknown) {
  const { page, limit, status, fundId, financialYear } = financePaginationSchema.parse(query);
  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;
  if (fundId) filter.fundId = new Types.ObjectId(fundId);
  if (financialYear) filter.financialYear = financialYear;

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    ExpenseModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    ExpenseModel.countDocuments(filter),
  ]);
  return { items: items.map(toExpenseDto), meta: buildPaginationMeta(page, limit, total) };
}

export async function submitExpense(id: string, req: Request) {
  const expense = await ExpenseModel.findById(id);
  if (!expense) throw new AppError(404, 'Expense not found.', 'NOT_FOUND');
  if (expense.status !== 'draft') {
    throw new AppError(400, 'Only draft expenses can be submitted.', 'INVALID_STATUS');
  }
  expense.status = 'submitted';
  expense.submittedBy = req.user?.id ? new Types.ObjectId(req.user.id) : undefined;
  await expense.save();
  return toExpenseDto(expense);
}

export async function approveExpense(id: string, req: Request) {
  const expense = await ExpenseModel.findById(id);
  if (!expense) throw new AppError(404, 'Expense not found.', 'NOT_FOUND');
  if (expense.status !== 'submitted') {
    throw new AppError(400, 'Only submitted expenses can be approved.', 'INVALID_STATUS');
  }
  expense.status = 'approved';
  expense.approvedBy = req.user?.id ? new Types.ObjectId(req.user.id) : undefined;
  await expense.save();
  return toExpenseDto(expense);
}

export async function rejectExpense(id: string, input: unknown, req: Request) {
  const { rejectionReason } = rejectExpenseSchema.parse(input);
  const expense = await ExpenseModel.findById(id);
  if (!expense) throw new AppError(404, 'Expense not found.', 'NOT_FOUND');
  if (expense.status !== 'submitted') {
    throw new AppError(400, 'Only submitted expenses can be rejected.', 'INVALID_STATUS');
  }
  expense.status = 'rejected';
  expense.rejectionReason = rejectionReason;
  expense.approvedBy = req.user?.id ? new Types.ObjectId(req.user.id) : undefined;
  await expense.save();
  return toExpenseDto(expense);
}

export async function markExpensePaid(id: string, req: Request) {
  const expense = await ExpenseModel.findById(id);
  if (!expense) throw new AppError(404, 'Expense not found.', 'NOT_FOUND');
  if (expense.status !== 'approved') {
    throw new AppError(400, 'Only approved expenses can be marked as paid.', 'INVALID_STATUS');
  }
  expense.status = 'paid';
  expense.paidAt = new Date();
  expense.approvedBy = req.user?.id ? new Types.ObjectId(req.user.id) : expense.approvedBy;
  await expense.save();

  if (expense.budgetId) {
    await BudgetModel.findByIdAndUpdate(expense.budgetId, { $inc: { spentAmountPaise: expense.amountPaise } });
  }
  await FundModel.findByIdAndUpdate(expense.fundId, { $inc: { balancePaise: -expense.amountPaise } });
  if (expense.accountId) {
    await AccountModel.findByIdAndUpdate(expense.accountId, { $inc: { balancePaise: -expense.amountPaise } });
  }

  return toExpenseDto(expense);
}

// --- Vendors ---

export async function createVendor(input: unknown) {
  const data = createVendorSchema.parse(input);
  const vendor = await VendorModel.create(data);
  return toVendorDto(vendor);
}

export async function updateVendor(id: string, input: unknown) {
  const data = updateVendorSchema.parse(input);
  const vendor = await VendorModel.findById(id);
  if (!vendor) throw new AppError(404, 'Vendor not found.', 'NOT_FOUND');
  Object.assign(vendor, data);
  await vendor.save();
  return toVendorDto(vendor);
}

export async function listVendors(query: unknown) {
  const { page, limit, search } = financePaginationSchema.parse(query);
  const filter: Record<string, unknown> = {};
  if (search) filter.name = { $regex: search, $options: 'i' };

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    VendorModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    VendorModel.countDocuments(filter),
  ]);
  return { items: items.map(toVendorDto), meta: buildPaginationMeta(page, limit, total) };
}

// --- Grants ---

export async function createGrant(input: unknown) {
  const data = createGrantSchema.parse(input);
  await ensureFundExists(data.fundId);
  const grantNumber = await generateGrantNumber();
  const grant = await GrantModel.create({
    ...data,
    grantNumber,
    fundId: new Types.ObjectId(data.fundId),
    startDate: new Date(data.startDate),
    endDate: data.endDate ? new Date(data.endDate) : undefined,
  });
  return toGrantDto(grant);
}

export async function updateGrant(id: string, input: unknown) {
  const data = updateGrantSchema.parse(input);
  const grant = await GrantModel.findById(id);
  if (!grant) throw new AppError(404, 'Grant not found.', 'NOT_FOUND');
  if (data.fundId) await ensureFundExists(data.fundId);
  if (data.startDate) grant.startDate = new Date(data.startDate);
  if (data.endDate) grant.endDate = new Date(data.endDate);
  Object.assign(grant, { ...data, startDate: grant.startDate, endDate: grant.endDate });
  if (data.fundId) grant.fundId = new Types.ObjectId(data.fundId);
  await grant.save();
  return toGrantDto(grant);
}

export async function listGrants(query: unknown) {
  const { page, limit, status, fundId, financialYear } = financePaginationSchema.parse(query);
  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;
  if (fundId) filter.fundId = new Types.ObjectId(fundId);
  if (financialYear) filter.financialYear = financialYear;

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    GrantModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    GrantModel.countDocuments(filter),
  ]);
  return { items: items.map(toGrantDto), meta: buildPaginationMeta(page, limit, total) };
}

// --- Bank Reconciliation ---

export async function createReconciliation(input: unknown) {
  const data = createBankReconciliationSchema.parse(input);
  const account = await AccountModel.findById(data.accountId);
  if (!account) throw new AppError(404, 'Account not found.', 'NOT_FOUND');

  const reconciliation = await BankReconciliationModel.create({
    ...data,
    accountId: new Types.ObjectId(data.accountId),
    statementDate: new Date(data.statementDate),
    entries: data.entries.map((e) => ({ ...e, date: new Date(e.date) })),
  });
  return toReconciliationDto(reconciliation);
}

export async function updateReconciliation(id: string, input: unknown) {
  const data = updateBankReconciliationSchema.parse(input);
  const reconciliation = await BankReconciliationModel.findById(id);
  if (!reconciliation) throw new AppError(404, 'Reconciliation not found.', 'NOT_FOUND');
  if (data.statementDate) reconciliation.statementDate = new Date(data.statementDate);
  if (data.entries) {
    reconciliation.entries = data.entries.map((e) => ({ ...e, date: new Date(e.date) }));
  }
  Object.assign(reconciliation, { ...data, statementDate: reconciliation.statementDate, entries: reconciliation.entries });
  await reconciliation.save();
  return toReconciliationDto(reconciliation);
}

export async function listReconciliations(query: unknown) {
  const { page, limit, status } = financePaginationSchema.parse(query);
  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    BankReconciliationModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    BankReconciliationModel.countDocuments(filter),
  ]);
  return { items: items.map(toReconciliationDto), meta: buildPaginationMeta(page, limit, total) };
}

// --- Overview ---

export async function getFinanceOverview(): Promise<FinanceOverview> {
  const [
    funds, accounts, budgets, pendingExpenses, activeGrants,
    categoryAgg, monthlyAgg,
  ] = await Promise.all([
    FundModel.aggregate([{ $group: { _id: null, total: { $sum: '$balancePaise' } } }]),
    AccountModel.aggregate([{ $group: { _id: null, total: { $sum: '$balancePaise' } } }]),
    BudgetModel.aggregate([
      { $group: { _id: null, allocated: { $sum: '$allocatedAmountPaise' }, spent: { $sum: '$spentAmountPaise' } } },
    ]),
    ExpenseModel.find({ status: { $in: ['submitted', 'approved'] } }),
    GrantModel.find({ status: 'active' }),
    ExpenseModel.aggregate([
      { $match: { status: { $in: ['approved', 'paid'] } } },
      { $group: { _id: '$category', amountPaise: { $sum: '$amountPaise' } } },
      { $sort: { amountPaise: -1 } },
      { $limit: 10 },
    ]),
    ExpenseModel.aggregate([
      { $match: { status: 'paid', paidAt: { $exists: true } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$paidAt' } },
          amountPaise: { $sum: '$amountPaise' },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 12 },
    ]),
  ]);

  return {
    totalFundBalancePaise: funds[0]?.total ?? 0,
    totalAccountBalancePaise: accounts[0]?.total ?? 0,
    totalBudgetAllocatedPaise: budgets[0]?.allocated ?? 0,
    totalBudgetSpentPaise: budgets[0]?.spent ?? 0,
    pendingExpensesCount: pendingExpenses.length,
    pendingExpensesAmountPaise: pendingExpenses.reduce((sum, e) => sum + e.amountPaise, 0),
    activeGrantsCount: activeGrants.length,
    totalGrantAmountPaise: activeGrants.reduce((sum, g) => sum + g.amountPaise, 0),
    expensesByCategory: categoryAgg.map((c: { _id: string; amountPaise: number }) => ({
      category: c._id,
      amountPaise: c.amountPaise,
    })),
    monthlyExpenses: monthlyAgg.map((m: { _id: string; amountPaise: number }) => ({
      month: m._id,
      amountPaise: m.amountPaise,
    })),
  };
}
