import { Schema, model, type Document, type Types } from 'mongoose';
import type { ExpenseStatus } from '@avataar/shared-types';

export interface IExpense extends Document {
  expenseNumber: string;
  title: string;
  description?: string;
  amountPaise: number;
  category: string;
  fundId: Types.ObjectId;
  accountId?: Types.ObjectId;
  budgetId?: Types.ObjectId;
  vendorId?: Types.ObjectId;
  status: ExpenseStatus;
  submittedBy?: Types.ObjectId;
  approvedBy?: Types.ObjectId;
  paidAt?: Date;
  financialYear: string;
  notes?: string;
  rejectionReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const expenseSchema = new Schema<IExpense>(
  {
    expenseNumber: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    description: String,
    amountPaise: { type: Number, required: true, min: 1 },
    category: { type: String, required: true, index: true },
    fundId: { type: Schema.Types.ObjectId, ref: 'Fund', required: true, index: true },
    accountId: { type: Schema.Types.ObjectId, ref: 'Account' },
    budgetId: { type: Schema.Types.ObjectId, ref: 'Budget' },
    vendorId: { type: Schema.Types.ObjectId, ref: 'Vendor' },
    status: {
      type: String,
      enum: ['draft', 'submitted', 'approved', 'rejected', 'paid'],
      default: 'draft',
      index: true,
    },
    submittedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    paidAt: Date,
    financialYear: { type: String, required: true, index: true },
    notes: String,
    rejectionReason: String,
  },
  { timestamps: true },
);

export const ExpenseModel = model<IExpense>('Expense', expenseSchema);
