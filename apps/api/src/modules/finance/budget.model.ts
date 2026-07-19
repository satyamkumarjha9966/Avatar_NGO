import { Schema, model, type Document, type Types } from 'mongoose';
import type { BudgetStatus } from '@avataar/shared-types';

export interface IBudget extends Document {
  name: string;
  fundId: Types.ObjectId;
  category: string;
  allocatedAmountPaise: number;
  spentAmountPaise: number;
  financialYear: string;
  status: BudgetStatus;
  createdAt: Date;
  updatedAt: Date;
}

const budgetSchema = new Schema<IBudget>(
  {
    name: { type: String, required: true, index: true },
    fundId: { type: Schema.Types.ObjectId, ref: 'Fund', required: true, index: true },
    category: { type: String, required: true, index: true },
    allocatedAmountPaise: { type: Number, required: true, min: 1 },
    spentAmountPaise: { type: Number, default: 0, min: 0 },
    financialYear: { type: String, required: true, index: true },
    status: { type: String, enum: ['draft', 'active', 'closed'], default: 'draft', index: true },
  },
  { timestamps: true },
);

export const BudgetModel = model<IBudget>('Budget', budgetSchema);
