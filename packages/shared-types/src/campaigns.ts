export type CampaignStatus =
  | 'draft'
  | 'pending_approval'
  | 'published'
  | 'paused'
  | 'target_achieved'
  | 'completed'
  | 'cancelled'
  | 'archived';

export interface CampaignMilestone {
  title: string;
  targetAmountPaise: number;
  achievedAt?: string;
}

export interface CrowdfundingCampaign {
  id: string;
  name: { en: string; hi?: string };
  slug: string;
  summary: { en: string; hi?: string };
  story: { en: string; hi?: string };
  coverImageUrl?: string;
  gallery: string[];
  videoUrl?: string;
  targetAmountPaise: number;
  collectedAmountPaise: number;
  donorCount: number;
  startDate: string;
  endDate: string;
  status: CampaignStatus;
  isFeatured: boolean;
  milestones: CampaignMilestone[];
  managerId?: string;
  seoTitle?: string;
  seoDescription?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignUpdate {
  id: string;
  campaignId: string;
  title: { en: string; hi?: string };
  content: { en: string; hi?: string };
  publishedAt: string;
  createdAt: string;
}

export interface CampaignDonorWallEntry {
  donorName: string;
  amountPaise: number;
  donatedAt: string;
}

export interface PublicCampaignDetail extends CrowdfundingCampaign {
  updates: CampaignUpdate[];
  donorWall: CampaignDonorWallEntry[];
  daysRemaining: number;
  progressPercent: number;
}
