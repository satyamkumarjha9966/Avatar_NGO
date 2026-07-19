import { Schema, model, type Document, type Types } from 'mongoose';
import type { MeetingDecisionStatus } from '@avataar/shared-types';

export interface IMeetingDecision extends Document {
  meetingId: Types.ObjectId;
  title: string;
  description?: string;
  decidedAt: Date;
  status: MeetingDecisionStatus;
  createdAt: Date;
  updatedAt: Date;
}

const meetingDecisionSchema = new Schema<IMeetingDecision>(
  {
    meetingId: { type: Schema.Types.ObjectId, ref: 'Meeting', required: true, index: true },
    title: { type: String, required: true },
    description: String,
    decidedAt: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ['approved', 'deferred', 'rejected'],
      default: 'approved',
    },
  },
  { timestamps: true },
);

export const MeetingDecisionModel = model<IMeetingDecision>('MeetingDecision', meetingDecisionSchema);
