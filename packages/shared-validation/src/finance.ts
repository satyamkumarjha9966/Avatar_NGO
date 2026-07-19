import { z } from 'zod';
import { paginationQuerySchema, objectIdSchema, emailSchema, mobileSchema, panSchema } from './auth.js';

export const financePaginationSchema = paginationQuerySchema.extend({
  status: z.string().optional(),
  fundId: objectIdSchema.optional(),
  financialYear: z.string().optional(),
});

export const createFundSchema = z.object({
  name: z.string().min(2, 'Fund name is required.'),
  description: z.string().optional(),
  fundType: z.enum(['restricted', 'unrestricted', 'endowment']).default('unrestricted'),
  balancePaise: z.coerce.number().int().min(0).default(0),
  currency: z.string().default('INR'),
  isActive: z.boolean().default(true),
});

export const updateFundSchema = createFundSchema.partial();

export const createAccountSchema = z.object({
  accountNumber: z.string().min(4, 'Account number is required.'),
  bankName: z.string().min(2, 'Bank name is required.'),
  accountName: z.string().min(2, 'Account name is required.'),
  accountType: z.enum(['savings', 'current']).default('current'),
  fundId: objectIdSchema,
  balancePaise: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

export const updateAccountSchema = createAccountSchema.partial();

export const createBudgetSchema = z.object({
  name: z.string().min(2, 'Budget name is required.'),
  fundId: objectIdSchema,
  category: z.string().min(2, 'Category is required.'),
  allocatedAmountPaise: z.coerce.number().int().positive('Allocated amount must be greater than zero.'),
  financialYear: z.string().regex(/^\d{4}-\d{2}$/, 'Financial year must be in YYYY-YY format.'),
  status: z.enum(['draft', 'active', 'closed']).default('draft'),
});

export const updateBudgetSchema = createBudgetSchema.partial();

export const createExpenseSchema = z.object({
  title: z.string().min(2, 'Title is required.'),
  description: z.string().optional(),
  amountPaise: z.coerce.number().int().positive('Amount must be greater than zero.'),
  category: z.string().min(2, 'Category is required.'),
  fundId: objectIdSchema,
  accountId: objectIdSchema.optional(),
  budgetId: objectIdSchema.optional(),
  vendorId: objectIdSchema.optional(),
  notes: z.string().optional(),
});

export const updateExpenseSchema = createExpenseSchema.partial();

export const rejectExpenseSchema = z.object({
  rejectionReason: z.string().min(5, 'Rejection reason is required.'),
});

export const createVendorSchema = z.object({
  name: z.string().min(2, 'Vendor name is required.'),
  contactPerson: z.string().optional(),
  email: emailSchema.optional(),
  phone: mobileSchema.optional(),
  pan: panSchema,
  gstin: z.string().optional(),
  address: z.string().optional(),
  isActive: z.boolean().default(true),
});

export const updateVendorSchema = createVendorSchema.partial();

export const createGrantSchema = z.object({
  name: z.string().min(2, 'Grant name is required.'),
  donorOrganization: z.string().min(2, 'Donor organization is required.'),
  amountPaise: z.coerce.number().int().positive('Grant amount must be greater than zero.'),
  receivedAmountPaise: z.coerce.number().int().min(0).default(0),
  fundId: objectIdSchema,
  status: z.enum(['pending', 'active', 'completed', 'cancelled']).default('pending'),
  startDate: z.string().min(1, 'Start date is required.'),
  endDate: z.string().optional(),
  conditions: z.string().optional(),
  financialYear: z.string().regex(/^\d{4}-\d{2}$/, 'Financial year must be in YYYY-YY format.'),
});

export const updateGrantSchema = createGrantSchema.partial();

export const reconciliationEntrySchema = z.object({
  date: z.string().min(1),
  description: z.string().min(1),
  amountPaise: z.coerce.number().int(),
  type: z.enum(['credit', 'debit']),
  matched: z.boolean().default(false),
});

export const createBankReconciliationSchema = z.object({
  accountId: objectIdSchema,
  statementDate: z.string().min(1, 'Statement date is required.'),
  bankBalancePaise: z.coerce.number().int(),
  bookBalancePaise: z.coerce.number().int(),
  reconciledBalancePaise: z.coerce.number().int(),
  entries: z.array(reconciliationEntrySchema).default([]),
  notes: z.string().optional(),
});

export const updateBankReconciliationSchema = createBankReconciliationSchema.partial().extend({
  status: z.enum(['pending', 'reconciled']).optional(),
});
