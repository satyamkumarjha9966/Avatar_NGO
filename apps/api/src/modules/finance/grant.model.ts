import { Schema, model, type Document, type Types } from 'mongoose';
import type { GrantStatus } from '@avataar/shared-types';

export interface IGrant extends Document {
  grantNumber: string;
  name: string;
  donorOrganization: string;
  amountPaise: number;
  receivedAmountPaise: number;
  fundId: Types.ObjectId;
  status: GrantStatus;
  startDate: Date;
  endDate?: Date;
  conditions?: string;
  financialYear: string;
  createdAt: Date;
  updatedAt: Date;
}

const grantSchema = new Schema<IGrant>(
  {
    grantNumber: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, index: true },
    donorOrganization: { type: String, required: true },
    amountPaise: { type: Number, required: true, min: 1 },
    receivedAmountPaise: { type: Number, default: 0, min: 0 },
    fundId: { type: Schema.Types.ObjectId, ref: 'Fund', required: true, index: true },
    status: {
      type: String,
      enum: ['pending', 'active', 'completed', 'cancelled'],
      default: 'pending',
      index: true,
    },
    startDate: { type: Date, required: true },
    endDate: Date,
    conditions: String,
    financialYear: { type: String, required: true, index: true },
  },
  { timestamps: true },
);

export const GrantModel = model<IGrant>('Grant', grantSchema);
