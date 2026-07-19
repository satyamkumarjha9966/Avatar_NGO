import { randomBytes } from 'node:crypto';
import type { Document, Types } from 'mongoose';
import { decrypt } from '../../utils/encryption.js';
import type { IMembershipPlan } from './membership-plan.model.js';
import type { IMembershipApplication } from './membership-application.model.js';
import type { IMember } from './member.model.js';
import type { IMembershipRenewal } from './membership-renewal.model.js';
import type { IPayment } from '../payments/payment.model.js';
import type {
  MembershipPlan,
  MembershipApplication,
  Member,
  MembershipRenewal,
  MembershipPayment,
} from '@avataar/shared-types';

function maskIdNumber(number: string): string {
  if (number.length <= 4) return '****';
  return `${'*'.repeat(number.length - 4)}${number.slice(-4)}`;
}

export function toPlanDto(doc: IMembershipPlan): MembershipPlan {
  return {
    id: doc._id.toString(),
    name: doc.name,
    description: doc.description,
    slug: doc.slug,
    planType: doc.planType,
    duration: doc.duration,
    durationMonths: doc.durationMonths,
    feeAmountPaise: doc.feeAmountPaise,
    benefits: doc.benefits,
    isActive: doc.isActive,
    sortOrder: doc.sortOrder,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function toApplicationDto(
  doc: IMembershipApplication,
  plan?: IMembershipPlan,
  includeSensitive = false,
): MembershipApplication {
  let numberMasked: string | undefined;
  if (includeSensitive && doc.identityDocument?.numberEncrypted) {
    try {
      numberMasked = maskIdNumber(decrypt(doc.identityDocument.numberEncrypted));
    } catch {
      numberMasked = '****';
    }
  } else if (doc.identityDocument?.numberEncrypted) {
    numberMasked = '****';
  }

  return {
    id: doc._id.toString(),
    applicationNumber: doc.applicationNumber,
    userId: doc.userId?.toString(),
    planId: doc.planId.toString(),
    plan: plan ? toPlanDto(plan) : undefined,
    status: doc.status,
    personalInfo: {
      ...doc.personalInfo,
      dateOfBirth: doc.personalInfo.dateOfBirth.toISOString().split('T')[0]!,
    },
    emergencyContact: doc.emergencyContact,
    identityDocument: {
      type: doc.identityDocument.type,
      numberMasked,
      documentUrl: doc.identityDocument.documentUrl,
    },
    supportingDocuments: doc.supportingDocuments,
    reasonForJoining: doc.reasonForJoining,
    consentGiven: doc.consentGiven,
    declarationAccepted: doc.declarationAccepted,
    adminNotes: doc.adminNotes.map((n) => ({
      note: n.note,
      authorId: n.authorId.toString(),
      createdAt: n.createdAt.toISOString(),
    })),
    statusHistory: doc.statusHistory.map((h) => ({
      status: h.status as MembershipApplication['statusHistory'][0]['status'],
      note: h.note,
      actorId: h.actorId?.toString(),
      createdAt: h.createdAt.toISOString(),
    })),
    paymentId: doc.paymentId?.toString(),
    memberId: doc.memberId?.toString(),
    submittedAt: doc.submittedAt?.toISOString(),
    reviewedAt: doc.reviewedAt?.toISOString(),
    approvedAt: doc.approvedAt?.toISOString(),
    rejectedAt: doc.rejectedAt?.toISOString(),
    rejectionReason: doc.rejectionReason,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function toMemberDto(doc: IMember): Member {
  return {
    id: doc._id.toString(),
    memberNumber: doc.memberNumber,
    userId: doc.userId.toString(),
    applicationId: doc.applicationId.toString(),
    planId: doc.planId.toString(),
    planSnapshot: doc.planSnapshot,
    status: doc.status,
    personalInfo: {
      ...doc.personalInfo,
      dateOfBirth: doc.personalInfo.dateOfBirth.toISOString().split('T')[0]!,
    },
    verificationCode: doc.verificationCode,
    certificateNumber: doc.certificateNumber,
    joinedAt: doc.joinedAt.toISOString(),
    expiresAt: doc.expiresAt?.toISOString(),
    lastRenewedAt: doc.lastRenewedAt?.toISOString(),
    suspendedAt: doc.suspendedAt?.toISOString(),
    suspendedReason: doc.suspendedReason,
    cancelledAt: doc.cancelledAt?.toISOString(),
    cancellationReason: doc.cancellationReason,
    statusHistory: doc.statusHistory.map((h) => ({
      status: h.status as Member['statusHistory'][0]['status'],
      note: h.note,
      actorId: h.actorId?.toString(),
      createdAt: h.createdAt.toISOString(),
    })),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function toRenewalDto(doc: IMembershipRenewal): MembershipRenewal {
  return {
    id: doc._id.toString(),
    memberId: doc.memberId.toString(),
    planId: doc.planId.toString(),
    previousExpiresAt: doc.previousExpiresAt?.toISOString(),
    newExpiresAt: doc.newExpiresAt?.toISOString(),
    feeAmountPaise: doc.feeAmountPaise,
    paymentId: doc.paymentId?.toString(),
    renewedAt: doc.renewedAt.toISOString(),
    renewedBy: doc.renewedBy.toString(),
    createdAt: doc.createdAt.toISOString(),
  };
}

export function toPaymentDto(doc: IPayment): MembershipPayment {
  return {
    id: doc._id.toString(),
    entityType: doc.entityType,
    entityId: doc.entityId.toString(),
    amountPaise: doc.amountPaise,
    currency: doc.currency,
    status: doc.status,
    razorpayOrderId: doc.razorpayOrderId,
    razorpayPaymentId: doc.razorpayPaymentId,
    paidAt: doc.paidAt?.toISOString(),
    createdAt: doc.createdAt.toISOString(),
  };
}

export function generateVerificationCode(): string {
  return randomBytes(16).toString('hex');
}

export function calculateExpiryDate(
  duration: string,
  durationMonths?: number,
  fromDate = new Date(),
): Date | undefined {
  if (duration === 'lifetime') return undefined;
  const months = duration === 'annual' ? 12 : (durationMonths ?? 12);
  const expiry = new Date(fromDate);
  expiry.setMonth(expiry.getMonth() + months);
  return expiry;
}

export function resolveMemberStatus(expiresAt?: Date, currentStatus?: string): IMember['status'] {
  if (currentStatus === 'suspended' || currentStatus === 'cancelled') {
    return currentStatus as IMember['status'];
  }
  if (!expiresAt) return 'active';
  const now = new Date();
  const thirtyDays = 30 * 24 * 60 * 60 * 1000;
  if (expiresAt < now) return 'expired';
  if (expiresAt.getTime() - now.getTime() <= thirtyDays) return 'expiring_soon';
  return 'active';
}

export function toObjectIdString(id: Types.ObjectId | string | Document): string {
  return typeof id === 'string' ? id : id.toString();
}
