import { Schema, model, type Document, type Types } from 'mongoose';
import type { CampaignStatus } from '@avataar/shared-types';

export interface ICampaignMilestone {
  title: string;
  targetAmountPaise: number;
  achievedAt?: Date;
}

export interface ICrowdfundingCampaign extends Document {
  name: { en: string; hi?: string };
  slug: string;
  summary: { en: string; hi?: string };
  story: { en: string; hi?: string };
  coverImageUrl?: string;
  gallery: string[];
  videoUrl?: string;
  targetAmountPaise: number;
  collectedAmountPaise: number;
  donorCount: number;
  startDate: Date;
  endDate: Date;
  status: CampaignStatus;
  isFeatured: boolean;
  milestones: ICampaignMilestone[];
  managerId?: Types.ObjectId;
  seoTitle?: string;
  seoDescription?: string;
  createdAt: Date;
  updatedAt: Date;
}

const campaignSchema = new Schema<ICrowdfundingCampaign>(
  {
    name: { en: { type: String, required: true }, hi: String },
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },
    summary: { en: { type: String, required: true }, hi: String },
    story: { en: { type: String, required: true }, hi: String },
    coverImageUrl: String,
    gallery: [String],
    videoUrl: String,
    targetAmountPaise: { type: Number, required: true, min: 1 },
    collectedAmountPaise: { type: Number, default: 0, min: 0 },
    donorCount: { type: Number, default: 0, min: 0 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true, index: true },
    status: {
      type: String,
      enum: ['draft', 'pending_approval', 'published', 'paused', 'target_achieved', 'completed', 'cancelled', 'archived'],
      default: 'draft',
      index: true,
    },
    isFeatured: { type: Boolean, default: false, index: true },
    milestones: [{ title: String, targetAmountPaise: Number, achievedAt: Date }],
    managerId: { type: Schema.Types.ObjectId, ref: 'User' },
    seoTitle: String,
    seoDescription: String,
  },
  { timestamps: true },
);

export const CrowdfundingCampaignModel = model<ICrowdfundingCampaign>('CrowdfundingCampaign', campaignSchema);
