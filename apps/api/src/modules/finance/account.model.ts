import { Schema, model, type Document, type Types } from 'mongoose';
import type { AccountType } from '@avataar/shared-types';

export interface IAccount extends Document {
  accountNumber: string;
  bankName: string;
  accountName: string;
  accountType: AccountType;
  fundId: Types.ObjectId;
  balancePaise: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const accountSchema = new Schema<IAccount>(
  {
    accountNumber: { type: String, required: true, index: true },
    bankName: { type: String, required: true },
    accountName: { type: String, required: true },
    accountType: { type: String, enum: ['savings', 'current'], default: 'current' },
    fundId: { type: Schema.Types.ObjectId, ref: 'Fund', required: true, index: true },
    balancePaise: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

export const AccountModel = model<IAccount>('Account', accountSchema);
