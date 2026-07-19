import { Schema, model, type Document, type Types } from 'mongoose';
import type { ProgramStatus, ImpactMetric } from '@avataar/shared-types';

export interface IProgramMilestone {
  title: string;
  description?: string;
  targetDate?: Date;
  completedAt?: Date;
}

export interface IProgram extends Document {
  name: { en: string; hi?: string };
  slug: string;
  summary: { en: string; hi?: string };
  description: { en: string; hi?: string };
  coverImageUrl?: string;
  category?: string;
  status: ProgramStatus;
  isFeatured: boolean;
  startDate?: Date;
  endDate?: Date;
  beneficiaryCount: number;
  milestones: IProgramMilestone[];
  impactMetrics: ImpactMetric[];
  managerId?: Types.ObjectId;
  seoTitle?: string;
  seoDescription?: string;
  createdAt: Date;
  updatedAt: Date;
}

const programSchema = new Schema<IProgram>(
  {
    name: { en: { type: String, required: true }, hi: String },
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },
    summary: { en: { type: String, required: true }, hi: String },
    description: { en: { type: String, required: true }, hi: String },
    coverImageUrl: String,
    category: String,
    status: { type: String, enum: ['draft', 'published', 'archived'], default: 'draft', index: true },
    isFeatured: { type: Boolean, default: false, index: true },
    startDate: Date,
    endDate: Date,
    beneficiaryCount: { type: Number, default: 0, min: 0 },
    milestones: [{
      title: String,
      description: String,
      targetDate: Date,
      completedAt: Date,
    }],
    impactMetrics: [{ name: String, value: Number, unit: String, period: String }],
    managerId: { type: Schema.Types.ObjectId, ref: 'User' },
    seoTitle: String,
    seoDescription: String,
  },
  { timestamps: true },
);

export const ProgramModel = model<IProgram>('Program', programSchema);
