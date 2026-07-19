import { Schema, model, type Document, type Types } from 'mongoose';
import type { GeneratedDocumentType, GeneratedDocumentStatus } from '@avataar/shared-types';

export interface IGeneratedDocument extends Document {
  documentType: GeneratedDocumentType;
  memberId: Types.ObjectId;
  documentNumber: string;
  verificationCode: string;
  filePath: string;
  status: GeneratedDocumentStatus;
  metadata: Record<string, unknown>;
  generatedAt: Date;
  revokedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const generatedDocumentSchema = new Schema<IGeneratedDocument>(
  {
    documentType: {
      type: String,
      enum: ['member_id_card', 'membership_certificate'],
      required: true,
      index: true,
    },
    memberId: { type: Schema.Types.ObjectId, ref: 'Member', required: true, index: true },
    documentNumber: { type: String, required: true, index: true },
    verificationCode: { type: String, required: true, unique: true, index: true },
    filePath: { type: String, required: true },
    status: { type: String, enum: ['active', 'revoked'], default: 'active', index: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
    generatedAt: { type: Date, default: Date.now },
    revokedAt: { type: Date },
  },
  { timestamps: true },
);

export const GeneratedDocumentModel = model<IGeneratedDocument>(
  'GeneratedDocument',
  generatedDocumentSchema,
);
