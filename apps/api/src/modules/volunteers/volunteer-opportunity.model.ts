import { Schema, model, type Document, type Types } from 'mongoose';
import type { VolunteerOpportunityStatus } from '@avataar/shared-types';

export interface IVolunteerOpportunity extends Document {
  title: { en: string; hi?: string };
  description: { en: string; hi?: string };
  location: string;
  startDate: Date;
  endDate: Date;
  slots: number;
  assignedCount: number;
  skillsRequired: string[];
  status: VolunteerOpportunityStatus;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const volunteerOpportunitySchema = new Schema<IVolunteerOpportunity>(
  {
    title: { en: { type: String, required: true }, hi: { type: String } },
    description: { en: { type: String, required: true }, hi: { type: String } },
    location: { type: String, required: true },
    startDate: { type: Date, required: true, index: true },
    endDate: { type: Date, required: true },
    slots: { type: Number, required: true, min: 1 },
    assignedCount: { type: Number, default: 0 },
    skillsRequired: [{ type: String }],
    status: {
      type: String,
      enum: ['draft', 'open', 'full', 'closed', 'completed'],
      default: 'open',
      index: true,
    },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

volunteerOpportunitySchema.index({ status: 1, startDate: 1 });

export const VolunteerOpportunityModel = model<IVolunteerOpportunity>(
  'VolunteerOpportunity',
  volunteerOpportunitySchema,
);
