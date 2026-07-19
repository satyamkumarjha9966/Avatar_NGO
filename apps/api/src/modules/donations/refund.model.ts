import { Schema, model, type Document, type Types } from 'mongoose';

export interface IRefund extends Document {
  donationId: Types.ObjectId;
  amountPaise: number;
  reason: string;
  status: 'pending' | 'processed' | 'failed';
  razorpayRefundId?: string;
  processedAt?: Date;
  processedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const refundSchema = new Schema<IRefund>(
  {
    donationId: { type: Schema.Types.ObjectId, ref: 'Donation', required: true, index: true },
    amountPaise: { type: Number, required: true, min: 1 },
    reason: { type: String, required: true },
    status: { type: String, enum: ['pending', 'processed', 'failed'], default: 'pending', index: true },
    razorpayRefundId: String,
    processedAt: Date,
    processedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

export const RefundModel = model<IRefund>('Refund', refundSchema);
