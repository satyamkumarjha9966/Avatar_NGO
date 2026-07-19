import { Schema, model, type Document, type Types } from 'mongoose';
import type { BeneficiaryStatus } from '@avataar/shared-types';

export interface IBeneficiary extends Document {
  beneficiaryNumber: string;
  fullName: string;
  dateOfBirth?: Date;
  gender?: 'male' | 'female' | 'other';
  mobile?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  programId?: Types.ObjectId;
  aadhaarEncrypted?: string;
  bankAccountEncrypted?: string;
  bankIfsc?: string;
  bankName?: string;
  status: BeneficiaryStatus;
  enrolledAt?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const beneficiarySchema = new Schema<IBeneficiary>(
  {
    beneficiaryNumber: { type: String, required: true, unique: true, index: true },
    fullName: { type: String, required: true, index: true },
    dateOfBirth: Date,
    gender: { type: String, enum: ['male', 'female', 'other'] },
    mobile: { type: String, index: true },
    email: { type: String, lowercase: true },
    address: String,
    city: String,
    state: String,
    postalCode: String,
    programId: { type: Schema.Types.ObjectId, ref: 'Program', index: true },
    aadhaarEncrypted: { type: String, select: false },
    bankAccountEncrypted: { type: String, select: false },
    bankIfsc: String,
    bankName: String,
    status: { type: String, enum: ['active', 'inactive', 'graduated'], default: 'active', index: true },
    enrolledAt: Date,
    notes: String,
  },
  { timestamps: true },
);

beneficiarySchema.index({ createdAt: -1 });

export const BeneficiaryModel = model<IBeneficiary>('Beneficiary', beneficiarySchema);
