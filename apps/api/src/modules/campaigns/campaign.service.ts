import type { Request } from 'express';
import { Types } from 'mongoose';
import { createCampaignSchema, updateCampaignSchema, createCampaignUpdateSchema, campaignPaginationSchema } from '@avataar/shared-validation';
import { AppError } from '../../middleware/error-handler.js';
import { CrowdfundingCampaignModel } from './campaign.model.js';
import { CampaignUpdateModel } from './campaign-update.model.js';
import { DonationModel } from '../donations/donation.model.js';
import { buildPaginationMeta } from '../../shared/mappers.js';
import type { CrowdfundingCampaign, CampaignUpdate, PublicCampaignDetail } from '@avataar/shared-types';

function toCampaignDto(doc: InstanceType<typeof CrowdfundingCampaignModel>): CrowdfundingCampaign {
  return {
    id: doc._id.toString(),
    name: doc.name,
    slug: doc.slug,
    summary: doc.summary,
    story: doc.story,
    coverImageUrl: doc.coverImageUrl,
    gallery: doc.gallery,
    videoUrl: doc.videoUrl,
    targetAmountPaise: doc.targetAmountPaise,
    collectedAmountPaise: doc.collectedAmountPaise,
    donorCount: doc.donorCount,
    startDate: doc.startDate.toISOString(),
    endDate: doc.endDate.toISOString(),
    status: doc.status,
    isFeatured: doc.isFeatured,
    milestones: doc.milestones.map((m) => ({
      title: m.title,
      targetAmountPaise: m.targetAmountPaise,
      achievedAt: m.achievedAt?.toISOString(),
    })),
    managerId: doc.managerId?.toString(),
    seoTitle: doc.seoTitle,
    seoDescription: doc.seoDescription,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export async function createCampaign(input: unknown, req: Request) {
  const data = createCampaignSchema.parse(input);
  const existing = await CrowdfundingCampaignModel.findOne({ slug: data.slug });
  if (existing) throw new AppError(409, 'Campaign slug exists.', 'SLUG_EXISTS');

  const campaign = await CrowdfundingCampaignModel.create({
    ...data,
    startDate: new Date(data.startDate),
    endDate: new Date(data.endDate),
    managerId: req.user?.id ? new Types.ObjectId(req.user.id) : undefined,
  });
  return toCampaignDto(campaign);
}

export async function updateCampaign(id: string, input: unknown) {
  const data = updateCampaignSchema.parse(input);
  const campaign = await CrowdfundingCampaignModel.findById(id);
  if (!campaign) throw new AppError(404, 'Campaign not found.', 'NOT_FOUND');
  if (data.startDate) campaign.startDate = new Date(data.startDate);
  if (data.endDate) campaign.endDate = new Date(data.endDate);
  Object.assign(campaign, { ...data, startDate: campaign.startDate, endDate: campaign.endDate });
  await campaign.save();
  return toCampaignDto(campaign);
}

export async function listCampaigns(query: unknown, publicOnly = false) {
  const { page, limit, search, status, featured } = campaignPaginationSchema.parse(query);
  const filter: Record<string, unknown> = publicOnly ? { status: { $in: ['published', 'target_achieved'] } } : {};
  if (status) filter.status = status;
  if (featured) filter.isFeatured = true;
  if (search) filter.$or = [{ 'name.en': { $regex: search, $options: 'i' } }, { slug: { $regex: search, $options: 'i' } }];

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    CrowdfundingCampaignModel.find(filter).sort({ isFeatured: -1, createdAt: -1 }).skip(skip).limit(limit),
    CrowdfundingCampaignModel.countDocuments(filter),
  ]);
  return { items: items.map(toCampaignDto), meta: buildPaginationMeta(page, limit, total) };
}

export async function getCampaignBySlug(slug: string, publicOnly = false): Promise<PublicCampaignDetail> {
  const filter: Record<string, unknown> = { slug };
  if (publicOnly) filter.status = { $in: ['published', 'target_achieved', 'completed'] };

  const campaign = await CrowdfundingCampaignModel.findOne(filter);
  if (!campaign) throw new AppError(404, 'Campaign not found.', 'NOT_FOUND');

  const [updates, donations] = await Promise.all([
    CampaignUpdateModel.find({ campaignId: campaign._id }).sort({ publishedAt: -1 }).limit(20),
    DonationModel.find({ campaignId: campaign._id, status: 'successful', consentDonorWall: true, isAnonymous: false })
      .select('donorDetails.name amountPaise paidAt isAnonymous consentDonorWall')
      .sort({ paidAt: -1 })
      .limit(50),
  ]);

  const now = new Date();
  const daysRemaining = Math.max(0, Math.ceil((campaign.endDate.getTime() - now.getTime()) / 86400000));
  const progressPercent = Math.min(100, Math.round((campaign.collectedAmountPaise / campaign.targetAmountPaise) * 100));

  return {
    ...toCampaignDto(campaign),
    updates: updates.map((u) => ({
      id: u._id.toString(),
      campaignId: u.campaignId.toString(),
      title: u.title,
      content: u.content,
      publishedAt: u.publishedAt.toISOString(),
      createdAt: u.createdAt.toISOString(),
    })),
    donorWall: donations.filter((d) => d.consentDonorWall && !d.isAnonymous).map((d) => ({
      donorName: d.donorDetails.name,
      amountPaise: d.amountPaise,
      donatedAt: d.paidAt?.toISOString() ?? '',
    })),
    daysRemaining,
    progressPercent,
  };
}

export async function publishCampaign(id: string) {
  const campaign = await CrowdfundingCampaignModel.findById(id);
  if (!campaign) throw new AppError(404, 'Campaign not found.', 'NOT_FOUND');
  campaign.status = 'published';
  await campaign.save();
  return toCampaignDto(campaign);
}

export async function addCampaignUpdate(campaignId: string, input: unknown) {
  const data = createCampaignUpdateSchema.parse(input);
  const campaign = await CrowdfundingCampaignModel.findById(campaignId);
  if (!campaign) throw new AppError(404, 'Campaign not found.', 'NOT_FOUND');

  const update = await CampaignUpdateModel.create({
    campaignId: campaign._id,
    title: data.title,
    content: data.content,
  });
  return {
    id: update._id.toString(),
    campaignId: update.campaignId.toString(),
    title: update.title,
    content: update.content,
    publishedAt: update.publishedAt.toISOString(),
    createdAt: update.createdAt.toISOString(),
  } satisfies CampaignUpdate;
}

export async function incrementCampaignTotals(campaignId: string, amountPaise: number) {
  const campaign = await CrowdfundingCampaignModel.findByIdAndUpdate(
    campaignId,
    { $inc: { collectedAmountPaise: amountPaise, donorCount: 1 } },
    { new: true },
  );
  if (!campaign) return;

  if (campaign.collectedAmountPaise >= campaign.targetAmountPaise && campaign.status === 'published') {
    campaign.status = 'target_achieved';
    await campaign.save();
  }
}

export { toCampaignDto };
