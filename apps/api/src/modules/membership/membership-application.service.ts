import type { Request } from 'express';
import { Types } from 'mongoose';
import {
  createMembershipApplicationSchema,
  updateMembershipApplicationSchema,
  membershipPaginationQuerySchema,
  rejectApplicationSchema,
  requestInfoSchema,
  adminNoteSchema,
} from '@avataar/shared-validation';
import { AppError } from '../../middleware/error-handler.js';
import { encrypt } from '../../utils/encryption.js';
import { auditFromRequest, createAuditLog } from '../audit/audit.service.js';
import { UserModel } from '../users/user.model.js';
import { RoleModel } from '../roles/role.model.js';
import { env } from '../../config/env.js';
import { MembershipApplicationModel } from './membership-application.model.js';
import { MemberModel } from './member.model.js';
import { MembershipRenewalModel } from './membership-renewal.model.js';
import {
  getMembershipPlanById,
  buildPlanSnapshot,
} from './membership-plan.service.js';
import {
  toApplicationDto,
  toMemberDto,
  toRenewalDto,
  generateVerificationCode,
  calculateExpiryDate,
  resolveMemberStatus,
} from './membership.mappers.js';
import { generateMemberNumber, generateApplicationNumber, generateCertificateNumber } from '../sequence/sequence.service.js';
import { generateMemberDocuments } from './document.service.js';
import { getOrganizationSettings } from '../settings/settings.service.js';
import { buildPaginationMeta } from '../../shared/mappers.js';
import {
  createMembershipPayment,
  markPaymentSuccessful,
} from '../payments/razorpay.service.js';
import { PaymentModel } from '../payments/payment.model.js';

async function addStatusHistory(
  application: InstanceType<typeof MembershipApplicationModel>,
  status: string,
  actorId?: string,
  note?: string,
) {
  application.statusHistory.push({
    status,
    note,
    actorId: actorId ? new Types.ObjectId(actorId) : undefined,
    createdAt: new Date(),
  });
}

export async function listApplications(query: unknown, req: Request) {
  const { page, limit, search, status } = membershipPaginationQuerySchema.parse(query);
  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;
  if (search) {
    filter.$or = [
      { applicationNumber: { $regex: search, $options: 'i' } },
      { 'personalInfo.fullName': { $regex: search, $options: 'i' } },
      { 'personalInfo.email': { $regex: search, $options: 'i' } },
    ];
  }
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    MembershipApplicationModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    MembershipApplicationModel.countDocuments(filter),
  ]);
  const canViewSensitive = req.user?.permissions.includes('members.view') ?? false;
  return {
    items: items.map((a) => toApplicationDto(a, undefined, canViewSensitive)),
    meta: buildPaginationMeta(page, limit, total),
  };
}

export async function getMyApplications(userId: string) {
  const apps = await MembershipApplicationModel.find({ userId }).sort({ createdAt: -1 });
  return apps.map((a) => toApplicationDto(a));
}

export async function getApplicationById(id: string, req: Request) {
  const app = await MembershipApplicationModel.findById(id).select('+identityDocument.numberEncrypted');
  if (!app) throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');

  const isOwner = req.user?.id === app.userId?.toString();
  const isAdmin = req.user?.permissions.some((p) =>
    ['members.view', 'members.review', 'members.approve'].includes(p),
  );
  if (!isOwner && !isAdmin) {
    throw new AppError(403, 'Access denied.', 'FORBIDDEN');
  }

  const plan = await getMembershipPlanById(app.planId.toString()).catch(() => undefined);
  return toApplicationDto(app, plan, isAdmin ?? false);
}

export async function createApplication(input: unknown, req: Request) {
  const data = createMembershipApplicationSchema.parse(input);
  const plan = await getMembershipPlanById(data.planId);
  if (!plan.isActive) throw new AppError(400, 'Selected plan is not active.', 'PLAN_INACTIVE');

  const applicationNumber = await generateApplicationNumber();
  const app = await MembershipApplicationModel.create({
    applicationNumber,
    userId: req.user?.id ? new Types.ObjectId(req.user.id) : undefined,
    planId: plan._id,
    status: 'draft',
    personalInfo: {
      ...data.personalInfo,
      dateOfBirth: new Date(data.personalInfo.dateOfBirth),
    },
    emergencyContact: data.emergencyContact,
    identityDocument: {
      type: data.identityDocument.type,
      numberEncrypted: encrypt(data.identityDocument.number),
      documentUrl: data.identityDocument.documentUrl,
    },
    supportingDocuments: data.supportingDocuments,
    reasonForJoining: data.reasonForJoining,
    consentGiven: data.consentGiven,
    declarationAccepted: data.declarationAccepted,
    statusHistory: [{ status: 'draft', actorId: req.user?.id ? new Types.ObjectId(req.user.id) : undefined, createdAt: new Date() }],
  });

  return toApplicationDto(app, plan);
}

export async function updateApplication(id: string, input: unknown, req: Request) {
  const data = updateMembershipApplicationSchema.parse(input);
  const app = await MembershipApplicationModel.findById(id);
  if (!app) throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');

  const isOwner = req.user?.id === app.userId?.toString();
  const isAdmin = req.user?.permissions.includes('members.review');
  if (!isOwner && !isAdmin) throw new AppError(403, 'Access denied.', 'FORBIDDEN');
  if (!['draft', 'additional_information_required'].includes(app.status)) {
    throw new AppError(400, 'Application cannot be edited in current status.', 'INVALID_STATUS');
  }

  if (data.personalInfo) {
    app.personalInfo = {
      ...app.personalInfo,
      ...data.personalInfo,
      dateOfBirth: data.personalInfo.dateOfBirth
        ? new Date(data.personalInfo.dateOfBirth)
        : app.personalInfo.dateOfBirth,
    };
  }
  if (data.emergencyContact) app.emergencyContact = data.emergencyContact;
  if (data.identityDocument?.number) {
    app.identityDocument.type = data.identityDocument.type ?? app.identityDocument.type;
    app.identityDocument.numberEncrypted = encrypt(data.identityDocument.number);
    if (data.identityDocument.documentUrl) app.identityDocument.documentUrl = data.identityDocument.documentUrl;
  }
  if (data.supportingDocuments) app.supportingDocuments = data.supportingDocuments;
  if (data.reasonForJoining) app.reasonForJoining = data.reasonForJoining;
  if (data.planId) {
    const plan = await getMembershipPlanById(data.planId);
    app.planId = plan._id;
  }

  await app.save();
  return toApplicationDto(app);
}

export async function submitApplication(id: string, req: Request) {
  const app = await MembershipApplicationModel.findById(id);
  if (!app) throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');
  if (app.userId?.toString() !== req.user?.id) {
    throw new AppError(403, 'Only the applicant can submit.', 'FORBIDDEN');
  }
  if (app.status !== 'draft' && app.status !== 'additional_information_required') {
    throw new AppError(400, 'Application cannot be submitted in current status.', 'INVALID_STATUS');
  }

  app.status = 'submitted';
  app.submittedAt = new Date();
  await addStatusHistory(app, 'submitted', req.user?.id);
  await app.save();

  await createAuditLog(auditFromRequest(req, {
    action: 'membership_application.submit',
    entityType: 'MembershipApplication',
    entityId: app._id.toString(),
  }));

  return toApplicationDto(app);
}

export async function startReview(id: string, req: Request) {
  const app = await MembershipApplicationModel.findById(id);
  if (!app) throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');
  if (app.status !== 'submitted') {
    throw new AppError(400, 'Only submitted applications can be reviewed.', 'INVALID_STATUS');
  }

  app.status = 'under_review';
  app.reviewedAt = new Date();
  await addStatusHistory(app, 'under_review', req.user?.id);
  await app.save();

  await createAuditLog(auditFromRequest(req, {
    action: 'membership_application.review',
    entityType: 'MembershipApplication',
    entityId: app._id.toString(),
  }));

  return toApplicationDto(app);
}

export async function requestAdditionalInfo(id: string, input: unknown, req: Request) {
  const { note } = requestInfoSchema.parse(input);
  const app = await MembershipApplicationModel.findById(id);
  if (!app) throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');

  app.status = 'additional_information_required';
  app.adminNotes.push({
    note,
    authorId: new Types.ObjectId(req.user!.id),
    createdAt: new Date(),
  });
  await addStatusHistory(app, 'additional_information_required', req.user?.id, note);
  await app.save();
  return toApplicationDto(app);
}

export async function approveApplication(id: string, req: Request) {
  const app = await MembershipApplicationModel.findById(id);
  if (!app) throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');
  if (!['under_review', 'submitted'].includes(app.status)) {
    throw new AppError(400, 'Application cannot be approved in current status.', 'INVALID_STATUS');
  }

  const plan = await getMembershipPlanById(app.planId.toString());

  if (plan.planType === 'paid' && plan.feeAmountPaise > 0) {
    app.status = 'payment_pending';
    app.approvedAt = new Date();
    await addStatusHistory(app, 'payment_pending', req.user?.id, 'Awaiting membership fee payment');
    await app.save();

    await createAuditLog(auditFromRequest(req, {
      action: 'membership_application.approve_pending_payment',
      entityType: 'MembershipApplication',
      entityId: app._id.toString(),
    }));

    return toApplicationDto(app, plan);
  }

  const member = await activateMemberFromApplication(app, plan, req);
  app.status = 'approved';
  app.approvedAt = new Date();
  app.memberId = member._id;
  await addStatusHistory(app, 'approved', req.user?.id);
  await app.save();

  await createAuditLog(auditFromRequest(req, {
    action: 'membership_application.approve',
    entityType: 'MembershipApplication',
    entityId: app._id.toString(),
    afterSummary: member.memberNumber,
  }));

  return { application: toApplicationDto(app, plan), member: toMemberDto(member) };
}

export async function rejectApplication(id: string, input: unknown, req: Request) {
  const { reason } = rejectApplicationSchema.parse(input);
  const app = await MembershipApplicationModel.findById(id);
  if (!app) throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');
  if (['approved', 'rejected', 'cancelled'].includes(app.status)) {
    throw new AppError(400, 'Application cannot be rejected in current status.', 'INVALID_STATUS');
  }

  app.status = 'rejected';
  app.rejectedAt = new Date();
  app.rejectionReason = reason;
  await addStatusHistory(app, 'rejected', req.user?.id, reason);
  await app.save();

  await createAuditLog(auditFromRequest(req, {
    action: 'membership_application.reject',
    entityType: 'MembershipApplication',
    entityId: app._id.toString(),
    reason,
  }));

  return toApplicationDto(app);
}

export async function addAdminNote(id: string, input: unknown, req: Request) {
  const { note } = adminNoteSchema.parse(input);
  const app = await MembershipApplicationModel.findById(id);
  if (!app) throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');

  app.adminNotes.push({
    note,
    authorId: new Types.ObjectId(req.user!.id),
    createdAt: new Date(),
  });
  await app.save();
  return toApplicationDto(app);
}

async function assignMemberRole(userId: Types.ObjectId) {
  const memberRole = await RoleModel.findOne({ name: 'member' });
  if (!memberRole) return;
  await UserModel.findByIdAndUpdate(userId, { $addToSet: { roles: memberRole._id } });
}

async function activateMemberFromApplication(
  app: InstanceType<typeof MembershipApplicationModel>,
  plan: Awaited<ReturnType<typeof getMembershipPlanById>>,
  req: Request,
) {
  if (app.memberId) {
    const existing = await MemberModel.findById(app.memberId);
    if (existing) return existing;
  }

  let userId = app.userId;
  if (!userId) {
    const existingUser = await UserModel.findOne({ email: app.personalInfo.email });
    if (existingUser) {
      userId = existingUser._id;
    } else {
      throw new AppError(400, 'Applicant must have a user account before approval.', 'USER_REQUIRED');
    }
  }

  const existingMember = await MemberModel.findOne({ userId, status: { $in: ['active', 'expiring_soon'] } });
  if (existingMember) {
    throw new AppError(409, 'User already has an active membership.', 'MEMBER_EXISTS');
  }

  const memberNumber = await generateMemberNumber(env.MEMBER_ID_PREFIX);
  const certificateNumber = await generateCertificateNumber(env.CERTIFICATE_PREFIX);
  const verificationCode = generateVerificationCode();
  const expiresAt = calculateExpiryDate(plan.duration, plan.durationMonths);

  const member = await MemberModel.create({
    memberNumber,
    userId,
    applicationId: app._id,
    planId: plan._id,
    planSnapshot: buildPlanSnapshot(plan),
    status: resolveMemberStatus(expiresAt),
    personalInfo: app.personalInfo,
    verificationCode,
    certificateNumber,
    joinedAt: new Date(),
    expiresAt,
    statusHistory: [{ status: 'active', actorId: req.user?.id ? new Types.ObjectId(req.user.id) : undefined, createdAt: new Date() }],
  });

  await assignMemberRole(userId);

  const settings = await getOrganizationSettings();
  await generateMemberDocuments(member, plan, settings.name.en);

  return member;
}

export async function completeApplicationPayment(applicationId: string, paymentId: string, req: Request) {
  const app = await MembershipApplicationModel.findById(applicationId);
  if (!app) throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');
  if (app.status !== 'payment_pending') {
    throw new AppError(400, 'Application is not awaiting payment.', 'INVALID_STATUS');
  }

  const payment = await PaymentModel.findById(paymentId);
  if (!payment || payment.status !== 'successful') {
    throw new AppError(400, 'Payment not completed.', 'PAYMENT_INCOMPLETE');
  }

  const plan = await getMembershipPlanById(app.planId.toString());
  const member = await activateMemberFromApplication(app, plan, req);

  app.status = 'approved';
  app.paymentId = payment._id;
  app.memberId = member._id;
  await addStatusHistory(app, 'approved', req.user?.id, 'Payment received');
  await app.save();

  return { application: toApplicationDto(app, plan), member: toMemberDto(member) };
}

export async function createApplicationPaymentOrder(applicationId: string, req: Request) {
  const app = await MembershipApplicationModel.findById(applicationId);
  if (!app) throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');

  const isOwner = app.userId?.toString() === req.user?.id;
  const isAdmin = req.user?.permissions.includes('members.approve');
  if (!isOwner && !isAdmin) throw new AppError(403, 'Access denied.', 'FORBIDDEN');

  if (!['payment_pending', 'under_review', 'submitted'].includes(app.status)) {
    throw new AppError(400, 'Payment not required for this application.', 'INVALID_STATUS');
  }

  const plan = await getMembershipPlanById(app.planId.toString());
  if (plan.planType !== 'paid' || plan.feeAmountPaise <= 0) {
    throw new AppError(400, 'This plan does not require payment.', 'NO_PAYMENT_REQUIRED');
  }

  const { payment, orderId, mockMode } = await createMembershipPayment({
    entityType: 'membership_application',
    entityId: app._id,
    userId: app.userId,
    amountPaise: plan.feeAmountPaise,
    receipt: `${env.RAZORPAY_RECEIPT_PREFIX}-MEM-${app.applicationNumber}`,
    notes: { applicationId: app._id.toString(), planId: plan._id.toString() },
  });

  if (app.status !== 'payment_pending') {
    app.status = 'payment_pending';
    await addStatusHistory(app, 'payment_pending', req.user?.id);
  }
  app.paymentId = payment._id;
  await app.save();

  return {
    paymentId: payment._id.toString(),
    orderId,
    amountPaise: plan.feeAmountPaise,
    currency: payment.currency,
    keyId: env.RAZORPAY_KEY_ID,
    mockMode,
  };
}

export { markPaymentSuccessful };
