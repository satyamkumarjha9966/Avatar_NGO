import type { FinanceOverview } from './finance.js';

export interface ReportDateFilter {
  dateFrom?: string;
  dateTo?: string;
  financialYear?: string;
}

export interface DonationsReportSummary {
  totalDonations: number;
  totalAmountPaise: number;
  averageAmountPaise: number;
  byPurpose: { purpose: string; count: number; amountPaise: number }[];
  monthlyTrend: { month: string; count: number; amountPaise: number }[];
}

export interface MembershipReportSummary {
  totalMembers: number;
  activeMembers: number;
  newMembersInPeriod: number;
  byPlanType: { planType: string; count: number }[];
  expiringSoon: number;
}

export interface VolunteerHoursReport {
  totalVolunteers: number;
  activeVolunteers: number;
  totalHoursLogged: number;
  hoursInPeriod: number;
  byMonth: { month: string; hours: number }[];
}

export interface ProgramImpactReport {
  totalPrograms: number;
  publishedPrograms: number;
  totalBeneficiaries: number;
  byCategory: { category: string; programCount: number; beneficiaries: number }[];
}

export interface CampaignProgressItem {
  id: string;
  name: string;
  targetAmountPaise: number;
  collectedAmountPaise: number;
  progressPercent: number;
  status: string;
}

export interface CampaignProgressReport {
  totalCampaigns: number;
  activeCampaigns: number;
  totalTargetAmountPaise: number;
  totalCollectedAmountPaise: number;
  campaigns: CampaignProgressItem[];
}

export interface ReportsDashboard {
  donations: DonationsReportSummary;
  membership: MembershipReportSummary;
  volunteers: VolunteerHoursReport;
  programs: ProgramImpactReport;
  finance: FinanceOverview;
  campaigns: CampaignProgressReport;
  generatedAt: string;
}

export type ReportExportType = 'donations' | 'members' | 'expenses';
