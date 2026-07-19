import { apiClient } from './api';
import type {
  ApiResponse,
  VolunteerApplication,
  Volunteer,
  VolunteerOpportunity,
  VolunteerAssignment,
  VolunteerAttendance,
  VolunteerPortalData,
} from '@avataar/shared-types';

export async function fetchPublicOpportunities(): Promise<VolunteerOpportunity[]> {
  const { data } = await apiClient.get<ApiResponse<VolunteerOpportunity[]>>('/public/volunteer-opportunities');
  if (!data.success) throw data;
  return data.data;
}

export async function submitVolunteerApplication(payload: unknown): Promise<VolunteerApplication> {
  const { data } = await apiClient.post<ApiResponse<VolunteerApplication>>('/volunteers/applications', payload);
  if (!data.success) throw data;
  return data.data;
}

export async function fetchMyApplications(): Promise<VolunteerApplication[]> {
  const { data } = await apiClient.get<ApiResponse<VolunteerApplication[]>>('/volunteers/applications/me');
  if (!data.success) throw data;
  return data.data;
}

export async function fetchVolunteerPortal(): Promise<VolunteerPortalData> {
  const { data } = await apiClient.get<ApiResponse<VolunteerPortalData>>('/volunteers/me');
  if (!data.success) throw data;
  return data.data;
}

export async function fetchAdminApplications(params?: Record<string, string>): Promise<VolunteerApplication[]> {
  const { data } = await apiClient.get<ApiResponse<VolunteerApplication[]>>('/volunteers/applications', { params });
  if (!data.success) throw data;
  return data.data;
}

export async function reviewVolunteerApplication(id: string): Promise<VolunteerApplication> {
  const { data } = await apiClient.post<ApiResponse<VolunteerApplication>>(`/volunteers/applications/${id}/review`);
  if (!data.success) throw data;
  return data.data;
}

export async function approveVolunteerApplication(id: string): Promise<{ application: VolunteerApplication; volunteer: Volunteer }> {
  const { data } = await apiClient.post<ApiResponse<{ application: VolunteerApplication; volunteer: Volunteer }>>(
    `/volunteers/applications/${id}/approve`,
  );
  if (!data.success) throw data;
  return data.data;
}

export async function rejectVolunteerApplication(id: string, reason: string): Promise<VolunteerApplication> {
  const { data } = await apiClient.post<ApiResponse<VolunteerApplication>>(
    `/volunteers/applications/${id}/reject`,
    { reason },
  );
  if (!data.success) throw data;
  return data.data;
}

export async function fetchVolunteers(params?: Record<string, string>): Promise<Volunteer[]> {
  const { data } = await apiClient.get<ApiResponse<Volunteer[]>>('/volunteers', { params });
  if (!data.success) throw data;
  return data.data;
}

export async function fetchOpportunities(params?: Record<string, string>): Promise<VolunteerOpportunity[]> {
  const { data } = await apiClient.get<ApiResponse<VolunteerOpportunity[]>>('/volunteers/opportunities', { params });
  if (!data.success) throw data;
  return data.data;
}

export async function createOpportunity(payload: unknown): Promise<VolunteerOpportunity> {
  const { data } = await apiClient.post<ApiResponse<VolunteerOpportunity>>('/volunteers/opportunities', payload);
  if (!data.success) throw data;
  return data.data;
}

export async function assignVolunteer(payload: { opportunityId: string; volunteerId: string; notes?: string }): Promise<VolunteerAssignment> {
  const { data } = await apiClient.post<ApiResponse<VolunteerAssignment>>('/volunteers/assignments', payload);
  if (!data.success) throw data;
  return data.data;
}

export async function fetchAssignments(params?: Record<string, string>): Promise<VolunteerAssignment[]> {
  const { data } = await apiClient.get<ApiResponse<VolunteerAssignment[]>>('/volunteers/assignments', { params });
  if (!data.success) throw data;
  return data.data;
}

export async function recordAttendance(payload: unknown): Promise<VolunteerAttendance> {
  const { data } = await apiClient.post<ApiResponse<VolunteerAttendance>>('/volunteers/attendance', payload);
  if (!data.success) throw data;
  return data.data;
}

export async function logVolunteerHours(payload: { volunteerId: string; hours: number; note?: string }): Promise<Volunteer> {
  const { data } = await apiClient.post<ApiResponse<Volunteer>>('/volunteers/hours', payload);
  if (!data.success) throw data;
  return data.data;
}
