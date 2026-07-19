import type { Request } from 'express';
import { Types } from 'mongoose';
import {
  createDonationSchema,
  createOfflineDonationSchema,
  donationPaginationQuerySchema,
  refundDonationSchema,
} from '@avataar/shared-validation';
import { env } from '../../config/env.js';
import { AppError } from '../../middleware/error-handler.js';
import { encrypt } from '../../utils/encryption.js';
import { auditFromRequest, createAuditLog } from '../audit/audit.service.js';
import { generateDonationNumber, generateReceiptNumber } from '../sequence/sequence.service.js';
import { createEntityPayment, markPaymentSuccessful } from '../payments/razorpay.service.js';
import { DonationModel } from './donation.model.js';
import { DonorProfileModel } from './donor-profile.model.js';
import { DonationReceiptModel } from './donation-receipt.model.js';
import { RefundModel } from './refund.model.js';
import { toDonationDto, toDonorProfileDto, getFinancialYear } from './donation.mappers.js';
import { generateDonationReceipt, getReceiptFilePath } from './donation-receipt.service.js';
import { getOrganizationSettings } from '../settings/settings.service.js';
import { incrementCampaignTotals } from '../campaigns/campaign.service.js';
import { CrowdfundingCampaignModel } from '../campaigns/campaign.model.js';
import { notifyDonationSuccess } from '../notifications/notification.service.js';
import { buildPaginationMeta } from '../../shared/mappers.js';
import type { PublicDonationVerification, DonorPortalData } from '@avataar/shared-types';

async function upsertDonorProfile(userId: Types.ObjectId, amountPaise: number, pan?: string) {
  const update: Record<string, unknown> = {
    $inc: { totalDonatedPaise: amountPaise, donationCount: 1 },
  };
  if (pan) {
    update.$set = { panEncrypted: encrypt(pan) };
  }
  const profile = await DonorProfileModel.findOneAndUpdate({ userId }, update, { upsert: true, new: true });
  return profile;
}

async function finalizeDonation(donationId: string, paymentId: string | undefined, req: Request) {
  const donation = await DonationModel.findById(donationId);
  if (!donation) throw new AppError(404, 'Donation not found.', 'DONATION_NOT_FOUND');
  if (donation.status === 'successful') return donation;

  const receiptNumber = await generateReceiptNumber(env.DONATION_RECEIPT_PREFIX);
  donation.status = 'successful';
  donation.receiptNumber = receiptNumber;
  donation.paymentId = paymentId ? new Types.ObjectId(paymentId) : donation.paymentId;
  donation.paidAt = new Date();
  donation.financialYear = getFinancialYear();
  donation.eligibleAmountPaise = donation.eligibleAmountPaise ?? donation.amountPaise;
  donation.nonEligibleAmountPaise = donation.nonEligibleAmountPaise ?? 0;

  if (donation.userId) {
    const profile = await upsertDonorProfile(
      donation.userId,
      donation.amountPaise,
      donation.donorDetails.panEncrypted ? undefined : undefined,
    );
    donation.donorProfileId = profile._id;
  }

  await donation.save();

  if (donation.campaignId) {
    await incrementCampaignTotals(donation.campaignId.toString(), donation.amountPaise);
  }

  const settings = await getOrganizationSettings();
  await generateDonationReceipt(donation, settings, receiptNumber);

  await createAuditLog(auditFromRequest(req, {
    action: 'donation.successful',
    entityType: 'Donation',
    entityId: donation._id.toString(),
    afterSummary: receiptNumber,
  }));

  void notifyDonationSuccess(donation).catch(() => undefined);

  return donation;
}

export async function createDonation(input: unknown, req: Request) {
  const data = createDonationSchema.parse(input);

  if (data.campaignId) {
    const campaign = await CrowdfundingCampaignModel.findById(data.campaignId);
    if (!campaign || !['published', 'target_achieved'].includes(campaign.status)) {
      throw new AppError(400, 'Campaign is not accepting donations.', 'CAMPAIGN_INACTIVE');
    }
  }

  const donationNumber = await generateDonationNumber(env.DONATION_RECEIPT_PREFIX);

  const donation = await DonationModel.create({
    donationNumber,
    userId: req.user?.id ? new Types.ObjectId(req.user.id) : undefined,
    status: 'created',
    paymentMethod: 'razorpay',
    amountPaise: data.amountPaise,
    currency: env.DEFAULT_CURRENCY,
    purpose: data.purpose,
    campaignId: data.campaignId ? new Types.ObjectId(data.campaignId) : undefined,
    donorDetails: {
      ...data.donorDetails,
      panEncrypted: data.donorDetails.pan ? encrypt(data.donorDetails.pan) : undefined,
    },
    isAnonymous: data.isAnonymous,
    consentDonorWall: data.consentDonorWall,
    consentCommunication: data.consentCommunication,
    taxReceiptRequested: data.taxReceiptRequested,
  });

  return toDonationDto(donation);
}

export async function createDonationPaymentOrder(donationId: string, req: Request) {
  const donation = await DonationModel.findById(donationId);
  if (!donation) throw new AppError(404, 'Donation not found.', 'DONATION_NOT_FOUND');
  if (donation.status === 'successful') {
    throw new AppError(400, 'Donation already completed.', 'ALREADY_PAID');
  }

  const isOwner = donation.userId?.toString() === req.user?.id;
  const isGuest = !donation.userId;
  if (!isOwner && !isGuest && !req.user?.permissions.includes('donations.verify')) {
    throw new AppError(403, 'Access denied.', 'FORBIDDEN');
  }

  const { payment, orderId, mockMode } = await createEntityPayment({
    entityType: 'donation',
    entityId: donation._id,
    userId: donation.userId,
    amountPaise: donation.amountPaise,
    receipt: `${env.RAZORPAY_RECEIPT_PREFIX}-DON-${donation.donationNumber}`,
    notes: { donationId: donation._id.toString() },
  });

  donation.status = 'pending';
  donation.paymentId = payment._id;
  await donation.save();

  return {
    paymentId: payment._id.toString(),
    orderId,
    amountPaise: donation.amountPaise,
    currency: payment.currency,
    keyId: env.RAZORPAY_KEY_ID,
    mockMode,
  };
}

export async function completeDonationPayment(donationId: string, paymentId: string, req: Request) {
  const donation = await finalizeDonation(donationId, paymentId, req);
  return toDonationDto(donation);
}

export async function createOfflineDonation(input: unknown, req: Request) {
  const data = createOfflineDonationSchema.parse(input);
  const donationNumber = await generateDonationNumber('AVA-DON');
  const receiptNumber = await generateReceiptNumber(env.DONATION_RECEIPT_PREFIX);

  const donation = await DonationModel.create({
    donationNumber,
    receiptNumber,
    userId: req.user?.id ? new Types.ObjectId(req.user.id) : undefined,
    status: 'successful',
    paymentMethod: data.paymentMethod,
    amountPaise: data.amountPaise,
    currency: env.DEFAULT_CURRENCY,
    purpose: data.purpose,
    donorDetails: {
      ...data.donorDetails,
      panEncrypted: data.donorDetails.pan ? encrypt(data.donorDetails.pan) : undefined,
    },
    isAnonymous: data.isAnonymous,
    consentDonorWall: data.consentDonorWall,
    consentCommunication: data.consentCommunication,
    taxReceiptRequested: data.taxReceiptRequested,
    eligibleAmountPaise: data.eligibleAmountPaise ?? data.amountPaise,
    nonEligibleAmountPaise: data.amountPaise - (data.eligibleAmountPaise ?? data.amountPaise),
    financialYear: getFinancialYear(),
    offlineReference: data.offlineReference,
    notes: data.notes,
    paidAt: new Date(),
    verifiedAt: new Date(),
    verifiedBy: new Types.ObjectId(req.user!.id),
  });

  const settings = await getOrganizationSettings();
  await generateDonationReceipt(donation, settings, receiptNumber);

  if (donation.userId) {
    await upsertDonorProfile(donation.userId, donation.amountPaise);
  }

  await createAuditLog(auditFromRequest(req, {
    action: 'donation.offline_create',
    entityType: 'Donation',
    entityId: donation._id.toString(),
    afterSummary: receiptNumber,
  }));

  return toDonationDto(donation);
}

export async function listDonations(query: unknown) {
  const { page, limit, search, status, paymentMethod } = donationPaginationQuerySchema.parse(query);
  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;
  if (paymentMethod) filter.paymentMethod = paymentMethod;
  if (search) {
    filter.$or = [
      { donationNumber: { $regex: search, $options: 'i' } },
      { receiptNumber: { $regex: search, $options: 'i' } },
      { 'donorDetails.name': { $regex: search, $options: 'i' } },
      { 'donorDetails.email': { $regex: search, $options: 'i' } },
    ];
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    DonationModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    DonationModel.countDocuments(filter),
  ]);

  return { items: items.map((d) => toDonationDto(d)), meta: buildPaginationMeta(page, limit, total) };
}

export async function getDonationById(id: string) {
  const donation = await DonationModel.findById(id);
  if (!donation) throw new AppError(404, 'Donation not found.', 'DONATION_NOT_FOUND');
  return toDonationDto(donation);
}

export async function getMyDonations(userId: string): Promise<DonorPortalData> {
  let profile = await DonorProfileModel.findOne({ userId });
  if (!profile) {
    profile = await DonorProfileModel.create({ userId: new Types.ObjectId(userId) });
  }

  const userDonations = await DonationModel.find({ userId, status: { $in: ['successful', 'partially_refunded', 'refunded'] } })
    .sort({ createdAt: -1 });

  return {
    profile: toDonorProfileDto(profile),
    donations: userDonations.map((d) => toDonationDto(d)),
    totalDonatedPaise: profile.totalDonatedPaise,
  };
}

export async function refundDonation(id: string, input: unknown, req: Request) {
  const { amountPaise, reason } = refundDonationSchema.parse(input);
  const donation = await DonationModel.findById(id);
  if (!donation) throw new AppError(404, 'Donation not found.', 'DONATION_NOT_FOUND');
  if (donation.status !== 'successful' && donation.status !== 'partially_refunded') {
    throw new AppError(400, 'Only successful donations can be refunded.', 'INVALID_STATUS');
  }

  const remaining = donation.amountPaise - donation.refundedAmountPaise;
  if (amountPaise > remaining) {
    throw new AppError(400, 'Refund amount exceeds remaining balance.', 'INVALID_AMOUNT');
  }

  const refund = await RefundModel.create({
    donationId: donation._id,
    amountPaise,
    reason,
    status: 'processed',
    processedAt: new Date(),
    processedBy: new Types.ObjectId(req.user!.id),
  });

  donation.refundedAmountPaise += amountPaise;
  donation.status = donation.refundedAmountPaise >= donation.amountPaise ? 'refunded' : 'partially_refunded';
  await donation.save();

  if (donation.donorProfileId) {
    await DonorProfileModel.findByIdAndUpdate(donation.donorProfileId, {
      $inc: { totalDonatedPaise: -amountPaise },
    });
  }

  await createAuditLog(auditFromRequest(req, {
    action: 'donation.refund',
    entityType: 'Donation',
    entityId: donation._id.toString(),
    reason,
    afterSummary: `Refunded ${amountPaise} paise`,
  }));

  return { donation: toDonationDto(donation), refund: { id: refund._id.toString(), amountPaise, reason } };
}

export async function verifyDonationPublic(receiptNumber: string): Promise<PublicDonationVerification> {
  const donation = await DonationModel.findOne({ receiptNumber, status: { $in: ['successful', 'partially_refunded'] } });
  if (!donation) throw new AppError(404, 'Receipt not found.', 'NOT_FOUND');

  return {
    receiptNumber,
    donorName: donation.isAnonymous ? 'Anonymous Donor' : donation.donorDetails.name,
    amountPaise: donation.amountPaise,
    purpose: donation.purpose,
    receiptDate: donation.paidAt?.toISOString() ?? donation.createdAt.toISOString(),
    financialYear: donation.financialYear ?? getFinancialYear(),
    isValid: donation.status === 'successful' || donation.status === 'partially_refunded',
  };
}

export async function getDonationReceiptPath(donationId: string, userId?: string, isAdmin = false): Promise<string> {
  const donation = await DonationModel.findById(donationId);
  if (!donation) throw new AppError(404, 'Donation not found.', 'DONATION_NOT_FOUND');
  if (!isAdmin && donation.userId?.toString() !== userId) {
    throw new AppError(403, 'Access denied.', 'FORBIDDEN');
  }
  if (!donation.receiptNumber) throw new AppError(404, 'Receipt not yet generated.', 'RECEIPT_NOT_FOUND');

  const path = await getReceiptFilePath(donation.receiptNumber);
  if (!path) throw new AppError(404, 'Receipt file not found.', 'RECEIPT_NOT_FOUND');
  return path;
}

export { markPaymentSuccessful, finalizeDonation };
