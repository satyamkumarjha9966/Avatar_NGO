import { apiClient } from './api';
import type {
  ApiResponse,
  MembershipPlan,
  MembershipApplication,
  MemberPortalData,
  PublicMemberVerification,
  PublicCertificateVerification,
  RazorpayOrderResponse,
} from '@avataar/shared-types';

export async function fetchPublicMembershipPlans(): Promise<MembershipPlan[]> {
  const { data } = await apiClient.get<ApiResponse<MembershipPlan[]>>('/public/membership-plans');
  if (!data.success) throw data;
  return data.data;
}

export async function createApplication(payload: unknown): Promise<MembershipApplication> {
  const { data } = await apiClient.post<ApiResponse<MembershipApplication>>('/membership-applications', payload);
  if (!data.success) throw data;
  return data.data;
}

export async function submitApplication(id: string): Promise<MembershipApplication> {
  const { data } = await apiClient.post<ApiResponse<MembershipApplication>>(`/membership-applications/${id}/submit`);
  if (!data.success) throw data;
  return data.data;
}

export async function fetchMyApplications(): Promise<MembershipApplication[]> {
  const { data } = await apiClient.get<ApiResponse<MembershipApplication[]>>('/membership-applications/me');
  if (!data.success) throw data;
  return data.data;
}

export async function fetchAdminApplications(params?: Record<string, string>): Promise<MembershipApplication[]> {
  const { data } = await apiClient.get<ApiResponse<MembershipApplication[]>>('/membership-applications', { params });
  if (!data.success) throw data;
  return data.data;
}

export async function reviewApplication(id: string): Promise<MembershipApplication> {
  const { data } = await apiClient.post<ApiResponse<MembershipApplication>>(`/membership-applications/${id}/review`);
  if (!data.success) throw data;
  return data.data;
}

export async function approveApplication(id: string): Promise<unknown> {
  const { data } = await apiClient.post<ApiResponse<unknown>>(`/membership-applications/${id}/approve`);
  if (!data.success) throw data;
  return data.data;
}

export async function rejectApplication(id: string, reason: string): Promise<MembershipApplication> {
  const { data } = await apiClient.post<ApiResponse<MembershipApplication>>(`/membership-applications/${id}/reject`, { reason });
  if (!data.success) throw data;
  return data.data;
}

export async function createPaymentOrder(applicationId: string): Promise<RazorpayOrderResponse> {
  const { data } = await apiClient.post<ApiResponse<RazorpayOrderResponse>>(`/membership-applications/${applicationId}/payment-order`);
  if (!data.success) throw data;
  return data.data;
}

export async function verifyPayment(payload: {
  paymentId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): Promise<unknown> {
  const { data } = await apiClient.post<ApiResponse<unknown>>('/payments/razorpay/verify', payload);
  if (!data.success) throw data;
  return data.data;
}

export async function fetchMemberPortal(): Promise<MemberPortalData | null> {
  const { data } = await apiClient.get<ApiResponse<MemberPortalData | null>>('/members/me');
  if (!data.success) throw data;
  return data.data;
}

export async function verifyMemberPublic(code: string): Promise<PublicMemberVerification> {
  const { data } = await apiClient.get<ApiResponse<PublicMemberVerification>>(`/public/verify/member/${code}`);
  if (!data.success) throw data;
  return data.data;
}

export async function verifyCertificatePublic(code: string): Promise<PublicCertificateVerification> {
  const { data } = await apiClient.get<ApiResponse<PublicCertificateVerification>>(`/public/verify/certificate/${code}`);
  if (!data.success) throw data;
  return data.data;
}

export function getIdCardDownloadUrl(): string {
  return `${apiClient.defaults.baseURL}/members/me/id-card`;
}

export function getCertificateDownloadUrl(): string {
  return `${apiClient.defaults.baseURL}/members/me/certificate`;
}

export function formatFee(paise: number): string {
  return `₹${(paise / 100).toLocaleString('en-IN')}`;
}
