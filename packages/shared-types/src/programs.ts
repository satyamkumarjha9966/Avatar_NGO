import type { LocalizedString, LocalizedHtml } from './cms.js';

export type ProgramStatus = 'draft' | 'published' | 'archived';
export type BeneficiaryStatus = 'active' | 'inactive' | 'graduated';
export type AssistanceType = 'financial' | 'material' | 'training' | 'healthcare' | 'education' | 'other';
export type ProjectStatus = 'planned' | 'in_progress' | 'completed' | 'on_hold';
export type ActivityStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled';

export interface ImpactMetric {
  name: string;
  value: number;
  unit?: string;
  period?: string;
}

export interface Milestone {
  title: string;
  description?: string;
  targetDate?: string;
  completedAt?: string;
}

export interface Beneficiary {
  id: string;
  beneficiaryNumber: string;
  fullName: string;
  dateOfBirth?: string;
  gender?: 'male' | 'female' | 'other';
  mobile?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  programId?: string;
  aadhaarMasked?: string;
  bankAccountMasked?: string;
  bankIfsc?: string;
  bankName?: string;
  status: BeneficiaryStatus;
  enrolledAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AssistanceRecord {
  id: string;
  beneficiaryId: string;
  programId?: string;
  projectId?: string;
  type: AssistanceType;
  description: string;
  amountPaise?: number;
  quantity?: number;
  unit?: string;
  providedAt: string;
  providedBy?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Program {
  id: string;
  name: LocalizedString;
  slug: string;
  summary: LocalizedString;
  description: LocalizedHtml;
  coverImageUrl?: string;
  category?: string;
  status: ProgramStatus;
  isFeatured: boolean;
  startDate?: string;
  endDate?: string;
  beneficiaryCount: number;
  milestones: Milestone[];
  impactMetrics: ImpactMetric[];
  managerId?: string;
  seoTitle?: string;
  seoDescription?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  programId: string;
  name: LocalizedString;
  description: LocalizedHtml;
  status: ProjectStatus;
  startDate?: string;
  endDate?: string;
  budgetPaise?: number;
  milestones: Milestone[];
  createdAt: string;
  updatedAt: string;
}

export interface Activity {
  id: string;
  programId: string;
  projectId?: string;
  title: LocalizedString;
  description: LocalizedHtml;
  status: ActivityStatus;
  scheduledAt?: string;
  completedAt?: string;
  location?: string;
  participantCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface PublicProgramDetail extends Program {
  projects: Project[];
  activities: Activity[];
}
