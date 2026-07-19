import { apiClient } from './api';
import type { ApiResponse, CrowdfundingCampaign, PublicCampaignDetail } from '@avataar/shared-types';

export async function fetchPublicCampaigns(): Promise<CrowdfundingCampaign[]> {
  const { data } = await apiClient.get<ApiResponse<CrowdfundingCampaign[]>>('/public/campaigns');
  if (!data.success) throw data;
  return data.data;
}

export async function fetchCampaignBySlug(slug: string): Promise<PublicCampaignDetail> {
  const { data } = await apiClient.get<ApiResponse<PublicCampaignDetail>>(`/public/campaigns/${slug}`);
  if (!data.success) throw data;
  return data.data;
}

export async function fetchAdminCampaigns(): Promise<CrowdfundingCampaign[]> {
  const { data } = await apiClient.get<ApiResponse<CrowdfundingCampaign[]>>('/campaigns');
  if (!data.success) throw data;
  return data.data;
}

export function formatAmount(paise: number): string {
  return `₹${(paise / 100).toLocaleString('en-IN')}`;
}
