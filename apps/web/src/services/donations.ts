import { apiClient } from './api';
import type { ApiResponse, Donation, DonorPortalData, PublicDonationVerification, RazorpayOrderResponse } from '@avataar/shared-types';

export async function createDonation(payload: unknown): Promise<Donation> {
  const { data } = await apiClient.post<ApiResponse<Donation>>('/donations', payload);
  if (!data.success) throw data;
  return data.data;
}

export async function createDonationPaymentOrder(donationId: string): Promise<RazorpayOrderResponse> {
  const { data } = await apiClient.post<ApiResponse<RazorpayOrderResponse>>(`/donations/${donationId}/payment-order`);
  if (!data.success) throw data;
  return data.data;
}

export async function verifyDonationPayment(payload: {
  paymentId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): Promise<unknown> {
  const { data } = await apiClient.post<ApiResponse<unknown>>('/payments/razorpay/verify', payload);
  if (!data.success) throw data;
  return data.data;
}

export async function fetchDonorPortal(): Promise<DonorPortalData> {
  const { data } = await apiClient.get<ApiResponse<DonorPortalData>>('/donations/me');
  if (!data.success) throw data;
  return data.data;
}

export async function fetchAdminDonations(params?: Record<string, string>): Promise<Donation[]> {
  const { data } = await apiClient.get<ApiResponse<Donation[]>>('/donations', { params });
  if (!data.success) throw data;
  return data.data;
}

export async function createOfflineDonation(payload: unknown): Promise<Donation> {
  const { data } = await apiClient.post<ApiResponse<Donation>>('/donations/offline', payload);
  if (!data.success) throw data;
  return data.data;
}

export async function refundDonation(id: string, amountPaise: number, reason: string): Promise<unknown> {
  const { data } = await apiClient.post<ApiResponse<unknown>>(`/donations/${id}/refund`, { amountPaise, reason });
  if (!data.success) throw data;
  return data.data;
}

export async function verifyDonationPublic(receiptNumber: string): Promise<PublicDonationVerification> {
  const { data } = await apiClient.get<ApiResponse<PublicDonationVerification>>(`/public/verify/donation/${receiptNumber}`);
  if (!data.success) throw data;
  return data.data;
}

export function formatAmount(paise: number): string {
  return `₹${(paise / 100).toLocaleString('en-IN')}`;
}

export function getReceiptDownloadUrl(donationId: string): string {
  return `${apiClient.defaults.baseURL}/donations/${donationId}/receipt`;
}
