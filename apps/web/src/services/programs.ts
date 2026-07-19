import { apiClient } from './api';
import type {
  ApiResponse,
  Program,
  PublicProgramDetail,
  Beneficiary,
  Project,
  Activity,
  AssistanceRecord,
} from '@avataar/shared-types';

export async function fetchPublicPrograms(): Promise<Program[]> {
  const { data } = await apiClient.get<ApiResponse<Program[]>>('/public/programs');
  if (!data.success) throw data;
  return data.data;
}

export async function fetchPublicProgramBySlug(slug: string): Promise<PublicProgramDetail> {
  const { data } = await apiClient.get<ApiResponse<PublicProgramDetail>>(`/public/programs/${slug}`);
  if (!data.success) throw data;
  return data.data;
}

export async function fetchAdminPrograms(): Promise<Program[]> {
  const { data } = await apiClient.get<ApiResponse<Program[]>>('/programs');
  if (!data.success) throw data;
  return data.data;
}

export async function createProgram(input: Record<string, unknown>): Promise<Program> {
  const { data } = await apiClient.post<ApiResponse<Program>>('/programs', input);
  if (!data.success) throw data;
  return data.data;
}

export async function publishProgram(id: string): Promise<Program> {
  const { data } = await apiClient.post<ApiResponse<Program>>(`/programs/${id}/publish`);
  if (!data.success) throw data;
  return data.data;
}

export async function fetchAdminBeneficiaries(): Promise<Beneficiary[]> {
  const { data } = await apiClient.get<ApiResponse<Beneficiary[]>>('/beneficiaries');
  if (!data.success) throw data;
  return data.data;
}

export async function createBeneficiary(input: Record<string, unknown>): Promise<Beneficiary> {
  const { data } = await apiClient.post<ApiResponse<Beneficiary>>('/beneficiaries', input);
  if (!data.success) throw data;
  return data.data;
}

export async function fetchProgramProjects(programId: string): Promise<Project[]> {
  const { data } = await apiClient.get<ApiResponse<Project[]>>(`/programs/${programId}/projects`);
  if (!data.success) throw data;
  return data.data;
}

export async function createProject(programId: string, input: Record<string, unknown>): Promise<Project> {
  const { data } = await apiClient.post<ApiResponse<Project>>(`/programs/${programId}/projects`, input);
  if (!data.success) throw data;
  return data.data;
}

export async function fetchProgramActivities(programId: string): Promise<Activity[]> {
  const { data } = await apiClient.get<ApiResponse<Activity[]>>(`/programs/${programId}/activities`);
  if (!data.success) throw data;
  return data.data;
}

export async function createAssistanceRecord(
  beneficiaryId: string,
  input: Record<string, unknown>,
): Promise<AssistanceRecord> {
  const { data } = await apiClient.post<ApiResponse<AssistanceRecord>>(
    `/beneficiaries/${beneficiaryId}/assistance`,
    input,
  );
  if (!data.success) throw data;
  return data.data;
}

export function formatBudget(paise?: number): string {
  if (paise == null) return '—';
  return `₹${(paise / 100).toLocaleString('en-IN')}`;
}
