import { MembershipApplicationModel } from '../membership/membership-application.model.js';
import { VolunteerApplicationModel } from '../volunteers/volunteer-application.model.js';
import { ExpenseModel } from '../finance/expense.model.js';
import { CrowdfundingCampaignModel } from '../campaigns/campaign.model.js';
import type { AdminDashboardStats } from '@avataar/shared-types';

const PENDING_MEMBERSHIP_STATUSES = ['submitted', 'under_review', 'payment_pending'] as const;
const PENDING_VOLUNTEER_STATUSES = ['submitted', 'under_review'] as const;

export async function getAdminDashboardStats(): Promise<AdminDashboardStats> {
  const [
    membershipApplications,
    volunteerApplications,
    expenses,
    campaigns,
  ] = await Promise.all([
    MembershipApplicationModel.countDocuments({ status: { $in: [...PENDING_MEMBERSHIP_STATUSES] } }),
    VolunteerApplicationModel.countDocuments({ status: { $in: [...PENDING_VOLUNTEER_STATUSES] } }),
    ExpenseModel.countDocuments({ status: 'submitted' }),
    CrowdfundingCampaignModel.countDocuments({ status: 'pending_approval' }),
  ]);

  const pendingApprovals = {
    membershipApplications,
    volunteerApplications,
    expenses,
    campaigns,
    total: membershipApplications + volunteerApplications + expenses + campaigns,
  };

  return {
    pendingApprovals,
    generatedAt: new Date().toISOString(),
  };
}
