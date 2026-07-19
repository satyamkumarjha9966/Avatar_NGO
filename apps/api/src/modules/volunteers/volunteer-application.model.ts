import { Schema, model, type Document, type Types } from 'mongoose';
import type { VolunteerApplicationStatus } from '@avataar/shared-types';

export interface IVolunteerPersonalInfo {
  fullName: string;
  photoUrl?: string;
  dateOfBirth: Date;
  gender: 'male' | 'female' | 'other' | 'prefer_not_to_say';
  email: string;
  mobile: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  occupation?: string;
  education?: string;
  preferredLanguage: 'en' | 'hi';
}

export interface IVolunteerApplication extends Document {
  applicationNumber: string;
  userId?: Types.ObjectId;
  status: VolunteerApplicationStatus;
  personalInfo: IVolunteerPersonalInfo;
  emergencyContact: { name: string; mobile: string; relation: string };
  skills: string[];
  availability: string;
  motivation: string;
  consentGiven: boolean;
  declarationAccepted: boolean;
  adminNotes: Array<{ note: string; authorId: Types.ObjectId; createdAt: Date }>;
  statusHistory: Array<{
    status: string;
    note?: string;
    actorId?: Types.ObjectId;
    createdAt: Date;
  }>;
  volunteerId?: Types.ObjectId;
  submittedAt?: Date;
  reviewedAt?: Date;
  approvedAt?: Date;
  rejectedAt?: Date;
  rejectionReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const volunteerApplicationSchema = new Schema<IVolunteerApplication>(
  {
    applicationNumber: { type: String, required: true, unique: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    status: {
      type: String,
      enum: ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'cancelled'],
      default: 'draft',
      index: true,
    },
    personalInfo: {
      fullName: { type: String, required: true },
      photoUrl: { type: String },
      dateOfBirth: { type: Date, required: true },
      gender: { type: String, enum: ['male', 'female', 'other', 'prefer_not_to_say'], required: true },
      email: { type: String, required: true, lowercase: true, index: true },
      mobile: { type: String, required: true, index: true },
      address: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      postalCode: { type: String, required: true },
      occupation: { type: String },
      education: { type: String },
      preferredLanguage: { type: String, enum: ['en', 'hi'], default: 'en' },
    },
    emergencyContact: {
      name: { type: String, required: true },
      mobile: { type: String, required: true },
      relation: { type: String, required: true },
    },
    skills: [{ type: String }],
    availability: { type: String, required: true },
    motivation: { type: String, required: true },
    consentGiven: { type: Boolean, required: true },
    declarationAccepted: { type: Boolean, required: true },
    adminNotes: [{
      note: String,
      authorId: { type: Schema.Types.ObjectId, ref: 'User' },
      createdAt: { type: Date, default: Date.now },
    }],
    statusHistory: [{
      status: String,
      note: String,
      actorId: { type: Schema.Types.ObjectId, ref: 'User' },
      createdAt: { type: Date, default: Date.now },
    }],
    volunteerId: { type: Schema.Types.ObjectId, ref: 'Volunteer' },
    submittedAt: { type: Date },
    reviewedAt: { type: Date },
    approvedAt: { type: Date },
    rejectedAt: { type: Date },
    rejectionReason: { type: String },
  },
  { timestamps: true },
);

volunteerApplicationSchema.index({ createdAt: -1 });
volunteerApplicationSchema.index({ status: 1, createdAt: -1 });

export const VolunteerApplicationModel = model<IVolunteerApplication>(
  'VolunteerApplication',
  volunteerApplicationSchema,
);
