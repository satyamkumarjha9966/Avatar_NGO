import type { SupportedLanguage } from '@avataar/shared-config';

export type MembershipPlanType = 'free' | 'paid';
export type MembershipDuration = 'annual' | 'lifetime' | 'custom';

export type ApplicationStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'additional_information_required'
  | 'payment_pending'
  | 'approved'
  | 'rejected'
  | 'cancelled';

export type MemberStatus =
  | 'active'
  | 'expiring_soon'
  | 'expired'
  | 'suspended'
  | 'cancelled';

export type PaymentStatus = 'created' | 'pending' | 'successful' | 'failed' | 'cancelled';

export type GeneratedDocumentType = 'member_id_card' | 'membership_certificate';
export type GeneratedDocumentStatus = 'active' | 'revoked';

export interface LocalizedText {
  en: string;
  hi?: string;
}

export interface MembershipPlan {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  slug: string;
  planType: MembershipPlanType;
  duration: MembershipDuration;
  durationMonths?: number;
  feeAmountPaise: number;
  benefits: { en: string[]; hi: string[] };
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface EmergencyContact {
  name: string;
  mobile: string;
  relation: string;
}

export interface IdentityDocument {
  type: string;
  numberMasked?: string;
  documentUrl?: string;
}

export interface ApplicationPersonalInfo {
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

export interface AdminNote {
  note: string;
  authorId: string;
  authorName?: string;
  createdAt: string;
}

export interface StatusHistoryEntry {
  status: ApplicationStatus | MemberStatus;
  note?: string;
  actorId?: string;
  actorName?: string;
  createdAt: string;
}

export interface MembershipApplication {
  id: string;
  applicationNumber: string;
  userId?: string;
  planId: string;
  plan?: MembershipPlan;
  status: ApplicationStatus;
  personalInfo: ApplicationPersonalInfo;
  emergencyContact: EmergencyContact;
  identityDocument: IdentityDocument;
  supportingDocuments: Array<{ name: string; url: string }>;
  reasonForJoining: string;
  consentGiven: boolean;
  declarationAccepted: boolean;
  adminNotes: AdminNote[];
  statusHistory: StatusHistoryEntry[];
  paymentId?: string;
  memberId?: string;
  submittedAt?: string;
  reviewedAt?: string;
  approvedAt?: string;
  rejectedAt?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MemberPlanSnapshot {
  name: LocalizedText;
  planType: MembershipPlanType;
  duration: MembershipDuration;
  durationMonths?: number;
  feeAmountPaise: number;
}

export interface Member {
  id: string;
  memberNumber: string;
  userId: string;
  applicationId: string;
  planId: string;
  planSnapshot: MemberPlanSnapshot;
  status: MemberStatus;
  personalInfo: ApplicationPersonalInfo;
  verificationCode: string;
  certificateNumber: string;
  joinedAt: string;
  expiresAt?: string;
  lastRenewedAt?: string;
  suspendedAt?: string;
  suspendedReason?: string;
  cancelledAt?: string;
  cancellationReason?: string;
  statusHistory: StatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface MembershipRenewal {
  id: string;
  memberId: string;
  planId: string;
  previousExpiresAt?: string;
  newExpiresAt?: string;
  feeAmountPaise: number;
  paymentId?: string;
  renewedAt: string;
  renewedBy: string;
  createdAt: string;
}

export interface MembershipPayment {
  id: string;
  entityType: 'membership_application' | 'membership_renewal' | 'donation';
  entityId: string;
  amountPaise: number;
  currency: string;
  status: PaymentStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  paidAt?: string;
  createdAt: string;
}

export interface RazorpayOrderResponse {
  orderId: string;
  amountPaise: number;
  currency: string;
  keyId: string;
  paymentId: string;
  mockMode?: boolean;
}

export interface PublicMemberVerification {
  memberNumber: string;
  fullName: string;
  planName: string;
  status: MemberStatus;
  joinedAt: string;
  expiresAt?: string;
  isValid: boolean;
}

export interface PublicCertificateVerification {
  certificateNumber: string;
  memberNumber: string;
  fullName: string;
  membershipCategory: string;
  issueDate: string;
  expiryDate?: string;
  isValid: boolean;
}

export interface MemberPortalData {
  member: Member;
  plan: MembershipPlan | null;
  renewals: MembershipRenewal[];
  application?: MembershipApplication;
}
