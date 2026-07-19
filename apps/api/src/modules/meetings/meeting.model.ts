import { Schema, model, type Document } from 'mongoose';
import type { MeetingStatus } from '@avataar/shared-types';

export interface IMeetingAttendee {
  name: string;
  email?: string;
  role?: string;
}

export interface IMeeting extends Document {
  title: string;
  date: Date;
  location?: string;
  status: MeetingStatus;
  attendees: IMeetingAttendee[];
  isRestricted: boolean;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

const attendeeSchema = new Schema<IMeetingAttendee>(
  {
    name: { type: String, required: true },
    email: String,
    role: String,
  },
  { _id: false },
);

const meetingSchema = new Schema<IMeeting>(
  {
    title: { type: String, required: true, index: true },
    date: { type: Date, required: true, index: true },
    location: String,
    status: {
      type: String,
      enum: ['scheduled', 'in_progress', 'completed', 'cancelled'],
      default: 'scheduled',
      index: true,
    },
    attendees: { type: [attendeeSchema], default: [] },
    isRestricted: { type: Boolean, default: false, index: true },
    description: String,
  },
  { timestamps: true },
);

export const MeetingModel = model<IMeeting>('Meeting', meetingSchema);
