import type { Request } from 'express';
import { Types } from 'mongoose';
import {
  membershipPaginationQuerySchema,
  suspendMemberSchema,
  cancelMemberSchema,
  createRenewalSchema,
} from '@avataar/shared-validation';
import { AppError } from '../../middleware/error-handler.js';
import { env } from '../../config/env.js';
import { auditFromRequest, createAuditLog } from '../audit/audit.service.js';
import { MemberModel } from './member.model.js';
import { MembershipApplicationModel } from './membership-application.model.js';
import { MembershipRenewalModel } from './membership-renewal.model.js';
import { MembershipPlanModel } from './membership-plan.model.js';
import {
  getMembershipPlanById,
  buildPlanSnapshot,
  listMembershipPlans,
} from './membership-plan.service.js';
import {
  toMemberDto,
  toRenewalDto,
  toApplicationDto,
  calculateExpiryDate,
  resolveMemberStatus,
} from './membership.mappers.js';
import { generateMemberDocuments, getActiveDocumentPath } from './document.service.js';
import { getOrganizationSettings } from '../settings/settings.service.js';
import { buildPaginationMeta } from '../../shared/mappers.js';
import { createMembershipPayment } from '../payments/razorpay.service.js';
import { PaymentModel } from '../payments/payment.model.js';
import type { MemberPortalData, PublicMemberVerification, PublicCertificateVerification } from '@avataar/shared-types';

export async function listMembers(query: unknown) {
  const { page, limit, search, status } = membershipPaginationQuerySchema.parse(query);
  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;
  if (search) {
    filter.$or = [
      { memberNumber: { $regex: search, $options: 'i' } },
      { 'personalInfo.fullName': { $regex: search, $options: 'i' } },
      { 'personalInfo.email': { $regex: search, $options: 'i' } },
    ];
  }
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    MemberModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    MemberModel.countDocuments(filter),
  ]);
  return { items: items.map(toMemberDto), meta: buildPaginationMeta(page, limit, total) };
}

export async function getMemberById(id: string) {
  const member = await MemberModel.findById(id);
  if (!member) throw new AppError(404, 'Member not found.', 'MEMBER_NOT_FOUND');
  return toMemberDto(member);
}

export async function getMyMemberProfile(userId: string): Promise<MemberPortalData | null> {
  const member = await MemberModel.findOne({
    userId,
    status: { $in: ['active', 'expiring_soon', 'expired', 'suspended'] },
  }).sort({ createdAt: -1 });

  if (!member) return null;

  const [plan, renewals, application] = await Promise.all([
    MembershipPlanModel.findById(member.planId),
    MembershipRenewalModel.find({ memberId: member._id }).sort({ renewedAt: -1 }),
    MembershipApplicationModel.findById(member.applicationId),
  ]);

  return {
    member: toMemberDto(member),
    plan: plan ? {
      id: plan._id.toString(),
      name: plan.name,
      description: plan.description,
      slug: plan.slug,
      planType: plan.planType,
      duration: plan.duration,
      durationMonths: plan.durationMonths,
      feeAmountPaise: plan.feeAmountPaise,
      benefits: plan.benefits,
      isActive: plan.isActive,
      sortOrder: plan.sortOrder,
      createdAt: plan.createdAt.toISOString(),
      updatedAt: plan.updatedAt.toISOString(),
    } : null,
    renewals: renewals.map(toRenewalDto),
    application: application ? toApplicationDto(application) : undefined,
  };
}

export async function suspendMember(id: string, input: unknown, req: Request) {
  const { reason } = suspendMemberSchema.parse(input);
  const member = await MemberModel.findById(id);
  if (!member) throw new AppError(404, 'Member not found.', 'MEMBER_NOT_FOUND');

  member.status = 'suspended';
  member.suspendedAt = new Date();
  member.suspendedReason = reason;
  member.statusHistory.push({
    status: 'suspended',
    note: reason,
    actorId: new Types.ObjectId(req.user!.id),
    createdAt: new Date(),
  });
  await member.save();

  await createAuditLog(auditFromRequest(req, {
    action: 'member.suspend',
    entityType: 'Member',
    entityId: member._id.toString(),
    reason,
  }));

  return toMemberDto(member);
}

export async function cancelMember(id: string, input: unknown, req: Request) {
  const { reason } = cancelMemberSchema.parse(input);
  const member = await MemberModel.findById(id);
  if (!member) throw new AppError(404, 'Member not found.', 'MEMBER_NOT_FOUND');

  member.status = 'cancelled';
  member.cancelledAt = new Date();
  member.cancellationReason = reason;
  member.statusHistory.push({
    status: 'cancelled',
    note: reason,
    actorId: new Types.ObjectId(req.user!.id),
    createdAt: new Date(),
  });
  await member.save();

  await createAuditLog(auditFromRequest(req, {
    action: 'member.cancel',
    entityType: 'Member',
    entityId: member._id.toString(),
    reason,
  }));

  return toMemberDto(member);
}

export async function initiateRenewal(memberId: string, input: unknown, req: Request) {
  const data = createRenewalSchema.parse(input);
  const member = await MemberModel.findById(memberId);
  if (!member) throw new AppError(404, 'Member not found.', 'MEMBER_NOT_FOUND');

  const isOwner = member.userId.toString() === req.user?.id;
  const canRenew = req.user?.permissions.includes('members.renew');
  if (!isOwner && !canRenew) throw new AppError(403, 'Access denied.', 'FORBIDDEN');

  const planId = data.planId ?? member.planId.toString();
  const plan = await getMembershipPlanById(planId);
  if (!plan.isActive) throw new AppError(400, 'Plan is not active.', 'PLAN_INACTIVE');
  if (plan.duration === 'lifetime') {
    throw new AppError(400, 'Lifetime memberships do not require renewal.', 'NO_RENEWAL_NEEDED');
  }

  const renewal = await MembershipRenewalModel.create({
    memberId: member._id,
    planId: plan._id,
    previousExpiresAt: member.expiresAt,
    feeAmountPaise: plan.feeAmountPaise,
    renewedAt: new Date(),
    renewedBy: new Types.ObjectId(req.user!.id),
  });

  if (plan.planType === 'paid' && plan.feeAmountPaise > 0) {
    const { payment, orderId, mockMode } = await createMembershipPayment({
      entityType: 'membership_renewal',
      entityId: renewal._id,
      userId: member.userId,
      amountPaise: plan.feeAmountPaise,
      receipt: `${env.RAZORPAY_RECEIPT_PREFIX}-REN-${member.memberNumber}`,
      notes: { memberId: member._id.toString(), renewalId: renewal._id.toString() },
    });
    renewal.paymentId = payment._id;
    await renewal.save();

    return {
      renewal: toRenewalDto(renewal),
      payment: {
        paymentId: payment._id.toString(),
        orderId,
        amountPaise: plan.feeAmountPaise,
        currency: payment.currency,
        keyId: env.RAZORPAY_KEY_ID,
        mockMode,
      },
    };
  }

  await completeRenewal(renewal._id.toString(), req);
  const updated = await MembershipRenewalModel.findById(renewal._id);
  return { renewal: toRenewalDto(updated!), payment: null };
}

export async function completeRenewal(renewalId: string, req: Request) {
  const renewal = await MembershipRenewalModel.findById(renewalId);
  if (!renewal) throw new AppError(404, 'Renewal not found.', 'RENEWAL_NOT_FOUND');

  const member = await MemberModel.findById(renewal.memberId);
  if (!member) throw new AppError(404, 'Member not found.', 'MEMBER_NOT_FOUND');

  const plan = await getMembershipPlanById(renewal.planId.toString());
  const baseDate = member.expiresAt && member.expiresAt > new Date() ? member.expiresAt : new Date();
  const newExpiresAt = calculateExpiryDate(plan.duration, plan.durationMonths, baseDate);

  renewal.newExpiresAt = newExpiresAt;
  await renewal.save();

  member.expiresAt = newExpiresAt;
  member.lastRenewedAt = new Date();
  member.status = resolveMemberStatus(newExpiresAt);
  member.planId = plan._id;
  member.planSnapshot = buildPlanSnapshot(plan);
  member.statusHistory.push({
    status: member.status,
    note: 'Membership renewed',
    actorId: req.user?.id ? new Types.ObjectId(req.user.id) : undefined,
    createdAt: new Date(),
  });
  await member.save();

  const settings = await getOrganizationSettings();
  await generateMemberDocuments(member, plan, settings.name.en);

  await createAuditLog(auditFromRequest(req, {
    action: 'member.renew',
    entityType: 'Member',
    entityId: member._id.toString(),
  }));

  return toMemberDto(member);
}

export async function completeRenewalPayment(renewalId: string, paymentId: string, req: Request) {
  const payment = await PaymentModel.findById(paymentId);
  if (!payment || payment.status !== 'successful') {
    throw new AppError(400, 'Payment not completed.', 'PAYMENT_INCOMPLETE');
  }
  return completeRenewal(renewalId, req);
}

export async function getMyRenewals(userId: string) {
  const member = await MemberModel.findOne({ userId }).sort({ createdAt: -1 });
  if (!member) return [];
  const renewals = await MembershipRenewalModel.find({ memberId: member._id }).sort({ renewedAt: -1 });
  return renewals.map(toRenewalDto);
}

export async function regenerateMemberDocuments(memberId: string, req: Request) {
  const member = await MemberModel.findById(memberId);
  if (!member) throw new AppError(404, 'Member not found.', 'MEMBER_NOT_FOUND');
  const plan = await getMembershipPlanById(member.planId.toString());
  const settings = await getOrganizationSettings();
  await generateMemberDocuments(member, plan, settings.name.en);
  return toMemberDto(member);
}

export async function getMemberDocumentPath(
  userId: string,
  documentType: 'member_id_card' | 'membership_certificate',
  isAdmin = false,
  memberId?: string,
): Promise<string> {
  let member;
  if (isAdmin && memberId) {
    member = await MemberModel.findById(memberId);
  } else {
    member = await MemberModel.findOne({ userId, status: { $ne: 'cancelled' } });
  }
  if (!member) throw new AppError(404, 'Member not found.', 'MEMBER_NOT_FOUND');

  const path = await getActiveDocumentPath(member._id.toString(), documentType);
  if (!path) throw new AppError(404, 'Document not found. Regenerate documents.', 'DOCUMENT_NOT_FOUND');
  return path;
}

export async function verifyMemberPublic(code: string): Promise<PublicMemberVerification> {
  const member = await MemberModel.findOne({ verificationCode: code });
  if (!member) throw new AppError(404, 'Member not found.', 'NOT_FOUND');

  const isValid = ['active', 'expiring_soon'].includes(member.status);
  return {
    memberNumber: member.memberNumber,
    fullName: member.personalInfo.fullName,
    planName: member.planSnapshot.name.en,
    status: member.status,
    joinedAt: member.joinedAt.toISOString(),
    expiresAt: member.expiresAt?.toISOString(),
    isValid,
  };
}

export async function verifyCertificatePublic(code: string): Promise<PublicCertificateVerification> {
  const member = await MemberModel.findOne({ certificateNumber: code });
  if (!member) throw new AppError(404, 'Certificate not found.', 'NOT_FOUND');

  const isValid = ['active', 'expiring_soon'].includes(member.status);
  return {
    certificateNumber: member.certificateNumber,
    memberNumber: member.memberNumber,
    fullName: member.personalInfo.fullName,
    membershipCategory: member.planSnapshot.name.en,
    issueDate: member.joinedAt.toISOString(),
    expiryDate: member.expiresAt?.toISOString(),
    isValid,
  };
}

export async function updateExpiredMemberStatuses(): Promise<number> {
  const now = new Date();
  const thirtyDays = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  const expiredResult = await MemberModel.updateMany(
    { status: { $in: ['active', 'expiring_soon'] }, expiresAt: { $lt: now } },
    { $set: { status: 'expired' } },
  );

  await MemberModel.updateMany(
    { status: 'active', expiresAt: { $gte: now, $lte: thirtyDays } },
    { $set: { status: 'expiring_soon' } },
  );

  return expiredResult.modifiedCount;
}

export { listMembershipPlans };
