export type FundType = 'restricted' | 'unrestricted' | 'endowment';

export type AccountType = 'savings' | 'current';

export type BudgetStatus = 'draft' | 'active' | 'closed';

export type ExpenseStatus = 'draft' | 'submitted' | 'approved' | 'rejected' | 'paid';

export type GrantStatus = 'pending' | 'active' | 'completed' | 'cancelled';

export type ReconciliationStatus = 'pending' | 'reconciled';

export type ReconciliationEntryType = 'credit' | 'debit';

export interface Fund {
  id: string;
  name: string;
  description?: string;
  fundType: FundType;
  balancePaise: number;
  currency: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Account {
  id: string;
  accountNumber: string;
  bankName: string;
  accountName: string;
  accountType: AccountType;
  fundId: string;
  balancePaise: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Budget {
  id: string;
  name: string;
  fundId: string;
  category: string;
  allocatedAmountPaise: number;
  spentAmountPaise: number;
  financialYear: string;
  status: BudgetStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Expense {
  id: string;
  expenseNumber: string;
  title: string;
  description?: string;
  amountPaise: number;
  category: string;
  fundId: string;
  accountId?: string;
  budgetId?: string;
  vendorId?: string;
  status: ExpenseStatus;
  submittedBy?: string;
  approvedBy?: string;
  paidAt?: string;
  financialYear: string;
  notes?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Vendor {
  id: string;
  name: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  pan?: string;
  gstin?: string;
  address?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Grant {
  id: string;
  grantNumber: string;
  name: string;
  donorOrganization: string;
  amountPaise: number;
  receivedAmountPaise: number;
  fundId: string;
  status: GrantStatus;
  startDate: string;
  endDate?: string;
  conditions?: string;
  financialYear: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReconciliationEntry {
  date: string;
  description: string;
  amountPaise: number;
  type: ReconciliationEntryType;
  matched: boolean;
}

export interface BankReconciliation {
  id: string;
  accountId: string;
  statementDate: string;
  bankBalancePaise: number;
  bookBalancePaise: number;
  reconciledBalancePaise: number;
  status: ReconciliationStatus;
  entries: ReconciliationEntry[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FinanceOverview {
  totalFundBalancePaise: number;
  totalAccountBalancePaise: number;
  totalBudgetAllocatedPaise: number;
  totalBudgetSpentPaise: number;
  pendingExpensesCount: number;
  pendingExpensesAmountPaise: number;
  activeGrantsCount: number;
  totalGrantAmountPaise: number;
  expensesByCategory: { category: string; amountPaise: number }[];
  monthlyExpenses: { month: string; amountPaise: number }[];
}
