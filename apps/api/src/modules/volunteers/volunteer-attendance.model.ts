import { Schema, model, type Document, type Types } from 'mongoose';
import type { VolunteerAttendanceStatus } from '@avataar/shared-types';

export interface IVolunteerAttendance extends Document {
  assignmentId: Types.ObjectId;
  opportunityId: Types.ObjectId;
  volunteerId: Types.ObjectId;
  date: Date;
  checkInTime?: string;
  checkOutTime?: string;
  hoursLogged: number;
  status: VolunteerAttendanceStatus;
  recordedBy: Types.ObjectId;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const volunteerAttendanceSchema = new Schema<IVolunteerAttendance>(
  {
    assignmentId: { type: Schema.Types.ObjectId, ref: 'VolunteerAssignment', required: true, index: true },
    opportunityId: { type: Schema.Types.ObjectId, ref: 'VolunteerOpportunity', required: true, index: true },
    volunteerId: { type: Schema.Types.ObjectId, ref: 'Volunteer', required: true, index: true },
    date: { type: Date, required: true, index: true },
    checkInTime: { type: String },
    checkOutTime: { type: String },
    hoursLogged: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['present', 'absent', 'partial'],
      default: 'present',
    },
    recordedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    notes: { type: String },
  },
  { timestamps: true },
);

volunteerAttendanceSchema.index({ assignmentId: 1, date: 1 }, { unique: true });

export const VolunteerAttendanceModel = model<IVolunteerAttendance>(
  'VolunteerAttendance',
  volunteerAttendanceSchema,
);
