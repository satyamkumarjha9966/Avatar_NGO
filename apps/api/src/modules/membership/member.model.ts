import { Schema, model, type Document, type Types } from 'mongoose';
import type { MemberStatus, MembershipPlanType, MembershipDuration } from '@avataar/shared-types';
import type { IApplicationPersonalInfo } from './membership-application.model.js';

export interface IMember extends Document {
  memberNumber: string;
  userId: Types.ObjectId;
  applicationId: Types.ObjectId;
  planId: Types.ObjectId;
  planSnapshot: {
    name: { en: string; hi?: string };
    planType: MembershipPlanType;
    duration: MembershipDuration;
    durationMonths?: number;
    feeAmountPaise: number;
  };
  status: MemberStatus;
  personalInfo: IApplicationPersonalInfo;
  verificationCode: string;
  certificateNumber: string;
  joinedAt: Date;
  expiresAt?: Date;
  lastRenewedAt?: Date;
  suspendedAt?: Date;
  suspendedReason?: string;
  cancelledAt?: Date;
  cancellationReason?: string;
  statusHistory: Array<{
    status: string;
    note?: string;
    actorId?: Types.ObjectId;
    createdAt: Date;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

const memberSchema = new Schema<IMember>(
  {
    memberNumber: { type: String, required: true, unique: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    applicationId: { type: Schema.Types.ObjectId, ref: 'MembershipApplication', required: true },
    planId: { type: Schema.Types.ObjectId, ref: 'MembershipPlan', required: true },
    planSnapshot: {
      name: { en: String, hi: String },
      planType: { type: String, enum: ['free', 'paid'] },
      duration: { type: String, enum: ['annual', 'lifetime', 'custom'] },
      durationMonths: Number,
      feeAmountPaise: Number,
    },
    status: {
      type: String,
      enum: ['active', 'expiring_soon', 'expired', 'suspended', 'cancelled'],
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
    verificationCode: { type: String, required: true, unique: true, index: true },
    certificateNumber: { type: String, required: true, unique: true, index: true },
    joinedAt: { type: Date, required: true, default: Date.now },
    expiresAt: { type: Date, index: true },
    lastRenewedAt: { type: Date },
    suspendedAt: { type: Date },
    suspendedReason: { type: String },
    cancelledAt: { type: Date },
    cancellationReason: { type: String },
    statusHistory: [{
      status: String,
      note: String,
      actorId: { type: Schema.Types.ObjectId, ref: 'User' },
      createdAt: { type: Date, default: Date.now },
    }],
  },
  { timestamps: true },
);

memberSchema.index({ createdAt: -1 });
memberSchema.index({ status: 1, expiresAt: 1 });

export const MemberModel = model<IMember>('Member', memberSchema);
