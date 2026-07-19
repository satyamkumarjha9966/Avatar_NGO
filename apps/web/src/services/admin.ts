import { apiClient } from './api';
import type { AdminDashboardStats, ApiResponse } from '@avataar/shared-types';

export async function fetchAdminStats(): Promise<AdminDashboardStats> {
  const { data } = await apiClient.get<ApiResponse<AdminDashboardStats>>('/admin/stats');
  if (!data.success) throw data;
  return data.data;
}
