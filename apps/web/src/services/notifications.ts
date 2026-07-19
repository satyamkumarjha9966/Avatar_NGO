import { apiClient } from './api';
import type { ApiResponse, Notification, NotificationPreference } from '@avataar/shared-types';

export async function fetchNotifications(params?: {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
}): Promise<{ items: Notification[]; meta?: Record<string, unknown> }> {
  const { data } = await apiClient.get<ApiResponse<Notification[]>>('/notifications', { params });
  if (!data.success) throw data;
  return { items: data.data, meta: data.meta };
}

export async function fetchUnreadCount(): Promise<number> {
  const { data } = await apiClient.get<ApiResponse<{ count: number }>>('/notifications/unread-count');
  if (!data.success) throw data;
  return data.data.count;
}

export async function markNotificationRead(id: string): Promise<Notification> {
  const { data } = await apiClient.post<ApiResponse<Notification>>(`/notifications/${id}/read`);
  if (!data.success) throw data;
  return data.data;
}

export async function markAllNotificationsRead(): Promise<{ updated: number }> {
  const { data } = await apiClient.post<ApiResponse<{ updated: number }>>('/notifications/read-all', {
    all: true,
  });
  if (!data.success) throw data;
  return data.data;
}

export async function fetchNotificationPreferences(): Promise<NotificationPreference> {
  const { data } = await apiClient.get<ApiResponse<NotificationPreference>>('/notifications/preferences');
  if (!data.success) throw data;
  return data.data;
}

export async function updateNotificationPreferences(
  input: Partial<Pick<NotificationPreference, 'emailEnabled' | 'whatsappEnabled' | 'inAppEnabled'>> & {
    categoryPreferences?: Partial<NotificationPreference['categoryPreferences']>;
  },
): Promise<NotificationPreference> {
  const { data } = await apiClient.patch<ApiResponse<NotificationPreference>>(
    '/notifications/preferences',
    input,
  );
  if (!data.success) throw data;
  return data.data;
}
