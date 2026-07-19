import { Schema, model, type Document, type Types } from 'mongoose';
import type { DonationStatus, DonationPaymentMethod } from '@avataar/shared-types';

export interface IDonorDetails {
  name: string;
  email: string;
  mobile: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country: string;
  panEncrypted?: string;
}

export interface IDonation extends Document {
  donationNumber: string;
  receiptNumber?: string;
  userId?: Types.ObjectId;
  donorProfileId?: Types.ObjectId;
  status: DonationStatus;
  paymentMethod: DonationPaymentMethod;
  paymentId?: Types.ObjectId;
  amountPaise: number;
  currency: string;
  purpose: string;
  donorDetails: IDonorDetails;
  isAnonymous: boolean;
  consentDonorWall: boolean;
  consentCommunication: boolean;
  taxReceiptRequested: boolean;
  eligibleAmountPaise?: number;
  nonEligibleAmountPaise?: number;
  financialYear?: string;
  offlineReference?: string;
  refundedAmountPaise: number;
  notes?: string;
  campaignId?: Types.ObjectId;
  paidAt?: Date;
  verifiedAt?: Date;
  verifiedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const donationSchema = new Schema<IDonation>(
  {
    donationNumber: { type: String, required: true, unique: true, index: true },
    receiptNumber: { type: String, unique: true, sparse: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    donorProfileId: { type: Schema.Types.ObjectId, ref: 'DonorProfile', index: true },
    status: {
      type: String,
      enum: ['created', 'pending', 'successful', 'failed', 'cancelled', 'refund_pending', 'partially_refunded', 'refunded'],
      default: 'created',
      index: true,
    },
    paymentMethod: {
      type: String,
      enum: ['razorpay', 'cash', 'cheque', 'bank_transfer', 'upi', 'in_kind'],
      required: true,
      index: true,
    },
    paymentId: { type: Schema.Types.ObjectId, ref: 'Payment' },
    amountPaise: { type: Number, required: true, min: 1 },
    currency: { type: String, default: 'INR' },
    purpose: { type: String, required: true },
    donorDetails: {
      name: { type: String, required: true },
      email: { type: String, required: true, lowercase: true, index: true },
      mobile: { type: String, required: true },
      address: String,
      city: String,
      state: String,
      postalCode: String,
      country: { type: String, default: 'IN' },
      panEncrypted: { type: String, select: false },
    },
    isAnonymous: { type: Boolean, default: false },
    consentDonorWall: { type: Boolean, default: false },
    consentCommunication: { type: Boolean, default: true },
    taxReceiptRequested: { type: Boolean, default: true },
    eligibleAmountPaise: Number,
    nonEligibleAmountPaise: Number,
    financialYear: String,
    offlineReference: String,
    refundedAmountPaise: { type: Number, default: 0 },
    notes: String,
    campaignId: { type: Schema.Types.ObjectId, ref: 'CrowdfundingCampaign', index: true },
    paidAt: { type: Date, index: true },
    verifiedAt: Date,
    verifiedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

donationSchema.index({ createdAt: -1 });

export const DonationModel = model<IDonation>('Donation', donationSchema);
