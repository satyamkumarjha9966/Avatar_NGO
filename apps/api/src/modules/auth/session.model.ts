import { Schema, model, type Document, type Types } from 'mongoose';

export interface ISession extends Document {
  userId: Types.ObjectId;
  refreshTokenHash: string;
  familyId: string;
  deviceInfo?: string;
  ipAddress?: string;
  userAgent?: string;
  isRevoked: boolean;
  revokedAt?: Date;
  revokedReason?: string;
  expiresAt: Date;
  lastActiveAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const sessionSchema = new Schema<ISession>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    refreshTokenHash: { type: String, required: true },
    familyId: { type: String, required: true, index: true },
    deviceInfo: { type: String },
    ipAddress: { type: String },
    userAgent: { type: String },
    isRevoked: { type: Boolean, default: false, index: true },
    revokedAt: { type: Date },
    revokedReason: { type: String },
    expiresAt: { type: Date, required: true, index: true },
    lastActiveAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

sessionSchema.index({ userId: 1, isRevoked: 1 });
sessionSchema.index({ refreshTokenHash: 1 });

export const SessionModel = model<ISession>('Session', sessionSchema);
