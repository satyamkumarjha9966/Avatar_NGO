import { Schema, model, type Document, type Types } from 'mongoose';
import type { VolunteerAssignmentStatus } from '@avataar/shared-types';

export interface IVolunteerAssignment extends Document {
  opportunityId: Types.ObjectId;
  volunteerId: Types.ObjectId;
  status: VolunteerAssignmentStatus;
  assignedBy: Types.ObjectId;
  assignedAt: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const volunteerAssignmentSchema = new Schema<IVolunteerAssignment>(
  {
    opportunityId: { type: Schema.Types.ObjectId, ref: 'VolunteerOpportunity', required: true, index: true },
    volunteerId: { type: Schema.Types.ObjectId, ref: 'Volunteer', required: true, index: true },
    status: {
      type: String,
      enum: ['assigned', 'confirmed', 'completed', 'cancelled'],
      default: 'assigned',
      index: true,
    },
    assignedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    assignedAt: { type: Date, required: true, default: Date.now },
    notes: { type: String },
  },
  { timestamps: true },
);

volunteerAssignmentSchema.index({ opportunityId: 1, volunteerId: 1 }, { unique: true });

export const VolunteerAssignmentModel = model<IVolunteerAssignment>(
  'VolunteerAssignment',
  volunteerAssignmentSchema,
);
