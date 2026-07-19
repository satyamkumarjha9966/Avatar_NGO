import { Schema, model, type Document, type Types } from 'mongoose';
import type { FundType } from '@avataar/shared-types';

export interface IFund extends Document {
  name: string;
  description?: string;
  fundType: FundType;
  balancePaise: number;
  currency: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const fundSchema = new Schema<IFund>(
  {
    name: { type: String, required: true, index: true },
    description: String,
    fundType: { type: String, enum: ['restricted', 'unrestricted', 'endowment'], default: 'unrestricted' },
    balancePaise: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: 'INR' },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

export const FundModel = model<IFund>('Fund', fundSchema);
