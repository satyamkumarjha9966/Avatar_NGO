import { Schema, model, type Document, type Types } from 'mongoose';
import type { AssistanceType } from '@avataar/shared-types';

export interface IAssistanceRecord extends Document {
  beneficiaryId: Types.ObjectId;
  programId?: Types.ObjectId;
  projectId?: Types.ObjectId;
  type: AssistanceType;
  description: string;
  amountPaise?: number;
  quantity?: number;
  unit?: string;
  providedAt: Date;
  providedBy?: Types.ObjectId;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const assistanceRecordSchema = new Schema<IAssistanceRecord>(
  {
    beneficiaryId: { type: Schema.Types.ObjectId, ref: 'Beneficiary', required: true, index: true },
    programId: { type: Schema.Types.ObjectId, ref: 'Program', index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', index: true },
    type: {
      type: String,
      enum: ['financial', 'material', 'training', 'healthcare', 'education', 'other'],
      required: true,
    },
    description: { type: String, required: true },
    amountPaise: { type: Number, min: 0 },
    quantity: { type: Number, min: 0 },
    unit: String,
    providedAt: { type: Date, required: true, index: true },
    providedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    notes: String,
  },
  { timestamps: true },
);

export const AssistanceRecordModel = model<IAssistanceRecord>('AssistanceRecord', assistanceRecordSchema);
