import { Schema, model, type Document, type Types } from 'mongoose';

export interface IDonationReceipt extends Document {
  receiptNumber: string;
  donationId: Types.ObjectId;
  financialYear: string;
  snapshot: Record<string, unknown>;
  filePath: string;
  status: 'active' | 'cancelled' | 'reissued';
  issuedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const donationReceiptSchema = new Schema<IDonationReceipt>(
  {
    receiptNumber: { type: String, required: true, unique: true, index: true },
    donationId: { type: Schema.Types.ObjectId, ref: 'Donation', required: true, index: true },
    financialYear: { type: String, required: true },
    snapshot: { type: Schema.Types.Mixed, required: true },
    filePath: { type: String, required: true },
    status: { type: String, enum: ['active', 'cancelled', 'reissued'], default: 'active', index: true },
    issuedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

export const DonationReceiptModel = model<IDonationReceipt>('DonationReceipt', donationReceiptSchema);
