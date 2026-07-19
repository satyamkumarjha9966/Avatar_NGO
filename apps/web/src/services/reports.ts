import { apiClient } from './api';
import type { ApiResponse, ReportsDashboard, ReportDateFilter } from '@avataar/shared-types';

export async function fetchReportsDashboard(filters?: ReportDateFilter): Promise<ReportsDashboard> {
  const { data } = await apiClient.get<ApiResponse<ReportsDashboard>>('/reports/dashboard', {
    params: filters,
  });
  if (!data.success) throw data;
  return data.data;
}

function buildExportParams(filters?: ReportDateFilter): Record<string, string> {
  const params: Record<string, string> = {};
  if (filters?.dateFrom) params.dateFrom = filters.dateFrom;
  if (filters?.dateTo) params.dateTo = filters.dateTo;
  if (filters?.financialYear) params.financialYear = filters.financialYear;
  return params;
}

async function downloadExport(path: string, filename: string, filters?: ReportDateFilter): Promise<void> {
  const response = await apiClient.get(path, {
    params: buildExportParams(filters),
    responseType: 'blob',
  });
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export async function exportDonationsCsv(filters?: ReportDateFilter): Promise<void> {
  await downloadExport('/reports/export/donations', 'donations-export.csv', filters);
}

export async function exportMembersCsv(filters?: ReportDateFilter): Promise<void> {
  await downloadExport('/reports/export/members', 'members-export.csv', filters);
}

export async function exportExpensesCsv(filters?: ReportDateFilter): Promise<void> {
  await downloadExport('/reports/export/expenses', 'expenses-export.csv', filters);
}

export async function exportReportsPdf(filters?: ReportDateFilter): Promise<void> {
  await downloadExport('/reports/export/pdf', 'reports-summary.pdf', filters);
}

export function formatAmount(paise: number): string {
  return `₹${(paise / 100).toLocaleString('en-IN')}`;
}
