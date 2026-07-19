import { apiClient } from './api';
import type {
  ApiResponse,
  Meeting,
  MeetingDetail,
  MeetingAgenda,
  MeetingDecision,
  MeetingActionItem,
  GovernanceDocument,
} from '@avataar/shared-types';

export async function fetchMeetings(): Promise<Meeting[]> {
  const { data } = await apiClient.get<ApiResponse<Meeting[]>>('/meetings');
  if (!data.success) throw data;
  return data.data;
}

export async function fetchMeetingById(id: string): Promise<MeetingDetail> {
  const { data } = await apiClient.get<ApiResponse<MeetingDetail>>(`/meetings/${id}`);
  if (!data.success) throw data;
  return data.data;
}

export async function createMeeting(input: {
  title: string;
  date: string;
  location?: string;
  status?: string;
  attendees?: { name: string; email?: string; role?: string }[];
  isRestricted?: boolean;
  description?: string;
}): Promise<Meeting> {
  const { data } = await apiClient.post<ApiResponse<Meeting>>('/meetings', input);
  if (!data.success) throw data;
  return data.data;
}

export async function updateMeeting(id: string, input: Partial<{
  title: string;
  date: string;
  location: string;
  status: string;
  isRestricted: boolean;
}>): Promise<Meeting> {
  const { data } = await apiClient.patch<ApiResponse<Meeting>>(`/meetings/${id}`, input);
  if (!data.success) throw data;
  return data.data;
}

export async function createAgendaItem(meetingId: string, input: {
  title: string;
  description?: string;
  sortOrder?: number;
  durationMinutes?: number;
  presenter?: string;
}): Promise<MeetingAgenda> {
  const { data } = await apiClient.post<ApiResponse<MeetingAgenda>>(`/meetings/${meetingId}/agenda`, input);
  if (!data.success) throw data;
  return data.data;
}

export async function createDecision(meetingId: string, input: {
  title: string;
  description?: string;
  status?: string;
}): Promise<MeetingDecision> {
  const { data } = await apiClient.post<ApiResponse<MeetingDecision>>(`/meetings/${meetingId}/decisions`, input);
  if (!data.success) throw data;
  return data.data;
}

export async function createActionItem(meetingId: string, input: {
  title: string;
  description?: string;
  assignedTo?: string;
  dueDate?: string;
  status?: string;
}): Promise<MeetingActionItem> {
  const { data } = await apiClient.post<ApiResponse<MeetingActionItem>>(`/meetings/${meetingId}/action-items`, input);
  if (!data.success) throw data;
  return data.data;
}

export async function fetchGovernanceDocuments(): Promise<GovernanceDocument[]> {
  const { data } = await apiClient.get<ApiResponse<GovernanceDocument[]>>('/meetings/documents');
  if (!data.success) throw data;
  return data.data;
}

export async function createGovernanceDocument(input: {
  title: string;
  documentType: string;
  description?: string;
  fileUrl?: string;
  fileName?: string;
  isRestricted?: boolean;
  meetingId?: string;
}): Promise<GovernanceDocument> {
  const { data } = await apiClient.post<ApiResponse<GovernanceDocument>>('/meetings/documents', input);
  if (!data.success) throw data;
  return data.data;
}

export function formatMeetingDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
