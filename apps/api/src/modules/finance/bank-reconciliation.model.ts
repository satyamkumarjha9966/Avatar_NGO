import { Schema, model, type Document, type Types } from 'mongoose';
import type { ReconciliationStatus, ReconciliationEntryType } from '@avataar/shared-types';

export interface IReconciliationEntry {
  date: Date;
  description: string;
  amountPaise: number;
  type: ReconciliationEntryType;
  matched: boolean;
}

export interface IBankReconciliation extends Document {
  accountId: Types.ObjectId;
  statementDate: Date;
  bankBalancePaise: number;
  bookBalancePaise: number;
  reconciledBalancePaise: number;
  status: ReconciliationStatus;
  entries: IReconciliationEntry[];
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const bankReconciliationSchema = new Schema<IBankReconciliation>(
  {
    accountId: { type: Schema.Types.ObjectId, ref: 'Account', required: true, index: true },
    statementDate: { type: Date, required: true },
    bankBalancePaise: { type: Number, required: true },
    bookBalancePaise: { type: Number, required: true },
    reconciledBalancePaise: { type: Number, required: true },
    status: { type: String, enum: ['pending', 'reconciled'], default: 'pending', index: true },
    entries: [{
      date: Date,
      description: String,
      amountPaise: Number,
      type: { type: String, enum: ['credit', 'debit'] },
      matched: { type: Boolean, default: false },
    }],
    notes: String,
  },
  { timestamps: true },
);

export const BankReconciliationModel = model<IBankReconciliation>('BankReconciliation', bankReconciliationSchema);
