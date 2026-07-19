import { Schema, model, type Document, type Types } from 'mongoose';
import type { ProjectStatus } from '@avataar/shared-types';
import type { IProgramMilestone } from './program.model.js';

export interface IProject extends Document {
  programId: Types.ObjectId;
  name: { en: string; hi?: string };
  description: { en: string; hi?: string };
  status: ProjectStatus;
  startDate?: Date;
  endDate?: Date;
  budgetPaise?: number;
  milestones: IProgramMilestone[];
  createdAt: Date;
  updatedAt: Date;
}

const projectSchema = new Schema<IProject>(
  {
    programId: { type: Schema.Types.ObjectId, ref: 'Program', required: true, index: true },
    name: { en: { type: String, required: true }, hi: String },
    description: { en: { type: String, required: true }, hi: String },
    status: {
      type: String,
      enum: ['planned', 'in_progress', 'completed', 'on_hold'],
      default: 'planned',
      index: true,
    },
    startDate: Date,
    endDate: Date,
    budgetPaise: { type: Number, min: 0 },
    milestones: [{
      title: String,
      description: String,
      targetDate: Date,
      completedAt: Date,
    }],
  },
  { timestamps: true },
);

export const ProjectModel = model<IProject>('Project', projectSchema);
