import { Schema, model, type Document, type Types } from 'mongoose';

export interface IDonorProfile extends Document {
  userId: Types.ObjectId;
  totalDonatedPaise: number;
  donationCount: number;
  preferredLanguage: 'en' | 'hi';
  communicationConsent: boolean;
  panEncrypted?: string;
  createdAt: Date;
  updatedAt: Date;
}

const donorProfileSchema = new Schema<IDonorProfile>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    totalDonatedPaise: { type: Number, default: 0 },
    donationCount: { type: Number, default: 0 },
    preferredLanguage: { type: String, enum: ['en', 'hi'], default: 'en' },
    communicationConsent: { type: Boolean, default: true },
    panEncrypted: { type: String, select: false },
  },
  { timestamps: true },
);

export const DonorProfileModel = model<IDonorProfile>('DonorProfile', donorProfileSchema);
