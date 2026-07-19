import { Schema, model, type Document, type Types } from 'mongoose';

export interface IMeetingAgenda extends Document {
  meetingId: Types.ObjectId;
  title: string;
  description?: string;
  sortOrder: number;
  durationMinutes?: number;
  presenter?: string;
  createdAt: Date;
  updatedAt: Date;
}

const meetingAgendaSchema = new Schema<IMeetingAgenda>(
  {
    meetingId: { type: Schema.Types.ObjectId, ref: 'Meeting', required: true, index: true },
    title: { type: String, required: true },
    description: String,
    sortOrder: { type: Number, default: 0 },
    durationMinutes: Number,
    presenter: String,
  },
  { timestamps: true },
);

export const MeetingAgendaModel = model<IMeetingAgenda>('MeetingAgenda', meetingAgendaSchema);
