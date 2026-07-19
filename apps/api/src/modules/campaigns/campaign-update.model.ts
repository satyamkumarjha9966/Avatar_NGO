import { Schema, model, type Document, type Types } from 'mongoose';

export interface ICampaignUpdate extends Document {
  campaignId: Types.ObjectId;
  title: { en: string; hi?: string };
  content: { en: string; hi?: string };
  publishedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const campaignUpdateSchema = new Schema<ICampaignUpdate>(
  {
    campaignId: { type: Schema.Types.ObjectId, ref: 'CrowdfundingCampaign', required: true, index: true },
    title: { en: { type: String, required: true }, hi: String },
    content: { en: { type: String, required: true }, hi: String },
    publishedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

export const CampaignUpdateModel = model<ICampaignUpdate>('CampaignUpdate', campaignUpdateSchema);
