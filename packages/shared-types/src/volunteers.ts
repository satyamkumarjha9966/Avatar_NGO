import type { SupportedLanguage } from '@avataar/shared-config';
import type { LocalizedText } from './membership.js';

export type VolunteerApplicationStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'cancelled';

export type VolunteerStatus = 'active' | 'inactive' | 'suspended';

export type VolunteerOpportunityStatus = 'draft' | 'open' | 'full' | 'closed' | 'completed';

export type VolunteerAssignmentStatus = 'assigned' | 'confirmed' | 'completed' | 'cancelled';

export type VolunteerAttendanceStatus = 'present' | 'absent' | 'partial';

export interface VolunteerPersonalInfo {
  fullName: string;
  photoUrl?: string;
  dateOfBirth: string;
  gender: 'male' | 'female' | 'other' | 'prefer_not_to_say';
  email: string;
  mobile: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  occupation?: string;
  education?: string;
  preferredLanguage: SupportedLanguage;
}

export interface VolunteerEmergencyContact {
  name: string;
  mobile: string;
  relation: string;
}

export interface VolunteerAdminNote {
  note: string;
  authorId: string;
  createdAt: string;
}

export interface VolunteerStatusHistoryEntry {
  status: string;
  note?: string;
  actorId?: string;
  createdAt: string;
}

export interface VolunteerApplication {
  id: string;
  applicationNumber: string;
  userId?: string;
  status: VolunteerApplicationStatus;
  personalInfo: VolunteerPersonalInfo;
  emergencyContact: VolunteerEmergencyContact;
  skills: string[];
  availability: string;
  motivation: string;
  consentGiven: boolean;
  declarationAccepted: boolean;
  adminNotes: VolunteerAdminNote[];
  statusHistory: VolunteerStatusHistoryEntry[];
  volunteerId?: string;
  submittedAt?: string;
  reviewedAt?: string;
  approvedAt?: string;
  rejectedAt?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Volunteer {
  id: string;
  volunteerNumber: string;
  userId: string;
  applicationId: string;
  status: VolunteerStatus;
  personalInfo: VolunteerPersonalInfo;
  skills: string[];
  availability: string;
  totalHoursLogged: number;
  joinedAt: string;
  statusHistory: VolunteerStatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface VolunteerOpportunity {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  location: string;
  startDate: string;
  endDate: string;
  slots: number;
  assignedCount: number;
  skillsRequired: string[];
  status: VolunteerOpportunityStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface VolunteerAssignment {
  id: string;
  opportunityId: string;
  volunteerId: string;
  status: VolunteerAssignmentStatus;
  assignedBy: string;
  assignedAt: string;
  notes?: string;
  opportunity?: VolunteerOpportunity;
  volunteer?: Volunteer;
  createdAt: string;
  updatedAt: string;
}

export interface VolunteerAttendance {
  id: string;
  assignmentId: string;
  opportunityId: string;
  volunteerId: string;
  date: string;
  checkInTime?: string;
  checkOutTime?: string;
  hoursLogged: number;
  status: VolunteerAttendanceStatus;
  recordedBy: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface VolunteerPortalData {
  volunteer: Volunteer | null;
  applications: VolunteerApplication[];
  assignments: VolunteerAssignment[];
  attendance: VolunteerAttendance[];
}
