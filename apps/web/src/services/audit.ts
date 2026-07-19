import { apiClient } from './api';
import type { ApiResponse, AuditLogEntry } from '@avataar/shared-types';

export interface AuditLogFilters {
  page?: number;
  limit?: number;
  action?: string;
  entityType?: string;
  actorEmail?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface AuditLogsResult {
  items: AuditLogEntry[];
  meta?: Record<string, unknown>;
}

export async function fetchAuditLogs(filters?: AuditLogFilters): Promise<AuditLogsResult> {
  const { data } = await apiClient.get<ApiResponse<AuditLogEntry[]>>('/audit', { params: filters });
  if (!data.success) throw data;
  return {
    items: data.data,
    meta: data.meta,
  };
}
