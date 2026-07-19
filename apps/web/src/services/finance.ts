import { apiClient } from './api';
import type {
  ApiResponse,
  Fund,
  Account,
  Budget,
  Expense,
  Vendor,
  Grant,
  FinanceOverview,
} from '@avataar/shared-types';

export async function fetchFinanceOverview(): Promise<FinanceOverview> {
  const { data } = await apiClient.get<ApiResponse<FinanceOverview>>('/finance/overview');
  if (!data.success) throw data;
  return data.data;
}

export async function fetchFunds(): Promise<Fund[]> {
  const { data } = await apiClient.get<ApiResponse<Fund[]>>('/finance/funds');
  if (!data.success) throw data;
  return data.data;
}

export async function fetchAccounts(): Promise<Account[]> {
  const { data } = await apiClient.get<ApiResponse<Account[]>>('/finance/accounts');
  if (!data.success) throw data;
  return data.data;
}

export async function fetchBudgets(): Promise<Budget[]> {
  const { data } = await apiClient.get<ApiResponse<Budget[]>>('/finance/budgets');
  if (!data.success) throw data;
  return data.data;
}

export async function fetchExpenses(): Promise<Expense[]> {
  const { data } = await apiClient.get<ApiResponse<Expense[]>>('/finance/expenses');
  if (!data.success) throw data;
  return data.data;
}

export async function fetchVendors(): Promise<Vendor[]> {
  const { data } = await apiClient.get<ApiResponse<Vendor[]>>('/finance/vendors');
  if (!data.success) throw data;
  return data.data;
}

export async function fetchGrants(): Promise<Grant[]> {
  const { data } = await apiClient.get<ApiResponse<Grant[]>>('/finance/grants');
  if (!data.success) throw data;
  return data.data;
}

export async function approveExpense(id: string): Promise<Expense> {
  const { data } = await apiClient.post<ApiResponse<Expense>>(`/finance/expenses/${id}/approve`);
  if (!data.success) throw data;
  return data.data;
}

export async function markExpensePaid(id: string): Promise<Expense> {
  const { data } = await apiClient.post<ApiResponse<Expense>>(`/finance/expenses/${id}/mark-paid`);
  if (!data.success) throw data;
  return data.data;
}

export function formatAmount(paise: number): string {
  return `₹${(paise / 100).toLocaleString('en-IN')}`;
}
