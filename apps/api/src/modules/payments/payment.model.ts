import { Schema, model, type Document, type Types } from 'mongoose';
import type { PaymentStatus } from '@avataar/shared-types';

export interface IPayment extends Document {
  entityType: 'membership_application' | 'membership_renewal' | 'donation';
  entityId: Types.ObjectId;
  userId?: Types.ObjectId;
  amountPaise: number;
  currency: string;
  status: PaymentStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  receiptNumber?: string;
  paidAt?: Date;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    entityType: {
      type: String,
      enum: ['membership_application', 'membership_renewal', 'donation'],
      required: true,
      index: true,
    },
    entityId: { type: Schema.Types.ObjectId, required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    amountPaise: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR' },
    status: {
      type: String,
      enum: ['created', 'pending', 'successful', 'failed', 'cancelled'],
      default: 'created',
      index: true,
    },
    razorpayOrderId: { type: String, index: true },
    razorpayPaymentId: { type: String, index: true },
    razorpaySignature: { type: String, select: false },
    receiptNumber: { type: String },
    paidAt: { type: Date },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: true },
);

paymentSchema.index({ entityType: 1, entityId: 1 });

export const PaymentModel = model<IPayment>('Payment', paymentSchema);
