import { Schema, model, type Document, type Types } from 'mongoose';
import type { VolunteerStatus } from '@avataar/shared-types';
import type { IVolunteerPersonalInfo } from './volunteer-application.model.js';

export interface IVolunteer extends Document {
  volunteerNumber: string;
  userId: Types.ObjectId;
  applicationId: Types.ObjectId;
  status: VolunteerStatus;
  personalInfo: IVolunteerPersonalInfo;
  skills: string[];
  availability: string;
  totalHoursLogged: number;
  joinedAt: Date;
  statusHistory: Array<{
    status: string;
    note?: string;
    actorId?: Types.ObjectId;
    createdAt: Date;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

const volunteerSchema = new Schema<IVolunteer>(
  {
    volunteerNumber: { type: String, required: true, unique: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    applicationId: { type: Schema.Types.ObjectId, ref: 'VolunteerApplication', required: true },
    status: {
      type: String,
      enum: ['active', 'inactive', 'suspended'],
      default: 'active',
      index: true,
    },
    personalInfo: {
      fullName: { type: String, required: true },
      photoUrl: { type: String },
      dateOfBirth: { type: Date, required: true },
      gender: { type: String, enum: ['male', 'female', 'other', 'prefer_not_to_say'] },
      email: { type: String, required: true, lowercase: true },
      mobile: { type: String, required: true },
      address: { type: String },
      city: { type: String },
      state: { type: String },
      postalCode: { type: String },
      occupation: { type: String },
      education: { type: String },
      preferredLanguage: { type: String, enum: ['en', 'hi'] },
    },
    skills: [{ type: String }],
    availability: { type: String, required: true },
    totalHoursLogged: { type: Number, default: 0 },
    joinedAt: { type: Date, required: true, default: Date.now },
    statusHistory: [{
      status: String,
      note: String,
      actorId: { type: Schema.Types.ObjectId, ref: 'User' },
      createdAt: { type: Date, default: Date.now },
    }],
  },
  { timestamps: true },
);

volunteerSchema.index({ createdAt: -1 });

export const VolunteerModel = model<IVolunteer>('Volunteer', volunteerSchema);
