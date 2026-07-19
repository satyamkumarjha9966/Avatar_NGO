import { Schema, model, type Document, type Types } from 'mongoose';

export interface IGovernanceDocument extends Document {
  title: string;
  documentType: string;
  description?: string;
  fileUrl?: string;
  fileName?: string;
  isRestricted: boolean;
  meetingId?: Types.ObjectId;
  uploadedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const governanceDocumentSchema = new Schema<IGovernanceDocument>(
  {
    title: { type: String, required: true, index: true },
    documentType: { type: String, required: true, index: true },
    description: String,
    fileUrl: String,
    fileName: String,
    isRestricted: { type: Boolean, default: false, index: true },
    meetingId: { type: Schema.Types.ObjectId, ref: 'Meeting', index: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

export const GovernanceDocumentModel = model<IGovernanceDocument>('GovernanceDocument', governanceDocumentSchema);
