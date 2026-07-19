import { Schema, model, type Document, type Types } from 'mongoose';
import type { ActivityStatus } from '@avataar/shared-types';

export interface IActivity extends Document {
  programId: Types.ObjectId;
  projectId?: Types.ObjectId;
  title: { en: string; hi?: string };
  description: { en: string; hi?: string };
  status: ActivityStatus;
  scheduledAt?: Date;
  completedAt?: Date;
  location?: string;
  participantCount?: number;
  createdAt: Date;
  updatedAt: Date;
}

const activitySchema = new Schema<IActivity>(
  {
    programId: { type: Schema.Types.ObjectId, ref: 'Program', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', index: true },
    title: { en: { type: String, required: true }, hi: String },
    description: { en: { type: String, required: true }, hi: String },
    status: {
      type: String,
      enum: ['scheduled', 'in_progress', 'completed', 'cancelled'],
      default: 'scheduled',
      index: true,
    },
    scheduledAt: Date,
    completedAt: Date,
    location: String,
    participantCount: { type: Number, min: 0 },
  },
  { timestamps: true },
);

export const ActivityModel = model<IActivity>('Activity', activitySchema);
