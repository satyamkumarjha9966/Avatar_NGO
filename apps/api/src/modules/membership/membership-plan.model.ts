import { Schema, model, type Document } from 'mongoose';
import type { MembershipPlanType, MembershipDuration } from '@avataar/shared-types';

export interface IMembershipPlan extends Document {
  name: { en: string; hi?: string };
  description: { en: string; hi?: string };
  slug: string;
  planType: MembershipPlanType;
  duration: MembershipDuration;
  durationMonths?: number;
  feeAmountPaise: number;
  benefits: { en: string[]; hi: string[] };
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const membershipPlanSchema = new Schema<IMembershipPlan>(
  {
    name: {
      en: { type: String, required: true },
      hi: { type: String },
    },
    description: {
      en: { type: String, required: true },
      hi: { type: String },
    },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    planType: { type: String, enum: ['free', 'paid'], required: true },
    duration: { type: String, enum: ['annual', 'lifetime', 'custom'], required: true },
    durationMonths: { type: Number },
    feeAmountPaise: { type: Number, required: true, default: 0, min: 0 },
    benefits: {
      en: [{ type: String }],
      hi: [{ type: String }],
    },
    isActive: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);

membershipPlanSchema.index({ isActive: 1, sortOrder: 1 });

export const MembershipPlanModel = model<IMembershipPlan>('MembershipPlan', membershipPlanSchema);
