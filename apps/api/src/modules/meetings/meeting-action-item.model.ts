import { Schema, model, type Document, type Types } from 'mongoose';
import type { MeetingActionItemStatus } from '@avataar/shared-types';

export interface IMeetingActionItem extends Document {
  meetingId: Types.ObjectId;
  title: string;
  description?: string;
  assignedTo?: string;
  dueDate?: Date;
  status: MeetingActionItemStatus;
  createdAt: Date;
  updatedAt: Date;
}

const meetingActionItemSchema = new Schema<IMeetingActionItem>(
  {
    meetingId: { type: Schema.Types.ObjectId, ref: 'Meeting', required: true, index: true },
    title: { type: String, required: true },
    description: String,
    assignedTo: String,
    dueDate: Date,
    status: {
      type: String,
      enum: ['open', 'in_progress', 'completed', 'cancelled'],
      default: 'open',
      index: true,
    },
  },
  { timestamps: true },
);

export const MeetingActionItemModel = model<IMeetingActionItem>('MeetingActionItem', meetingActionItemSchema);
