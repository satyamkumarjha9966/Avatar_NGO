import { Schema, model, type Document, type Types } from 'mongoose';

export interface IMeetingMinute extends Document {
  meetingId: Types.ObjectId;
  content: string;
  recordedBy?: string;
  recordedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const meetingMinuteSchema = new Schema<IMeetingMinute>(
  {
    meetingId: { type: Schema.Types.ObjectId, ref: 'Meeting', required: true, index: true },
    content: { type: String, required: true },
    recordedBy: String,
    recordedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

export const MeetingMinuteModel = model<IMeetingMinute>('MeetingMinute', meetingMinuteSchema);
