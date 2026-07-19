import { Schema, model, type Document, type Types } from 'mongoose';

export interface IMembershipRenewal extends Document {
  memberId: Types.ObjectId;
  planId: Types.ObjectId;
  previousExpiresAt?: Date;
  newExpiresAt?: Date;
  feeAmountPaise: number;
  paymentId?: Types.ObjectId;
  renewedAt: Date;
  renewedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const membershipRenewalSchema = new Schema<IMembershipRenewal>(
  {
    memberId: { type: Schema.Types.ObjectId, ref: 'Member', required: true, index: true },
    planId: { type: Schema.Types.ObjectId, ref: 'MembershipPlan', required: true },
    previousExpiresAt: { type: Date },
    newExpiresAt: { type: Date },
    feeAmountPaise: { type: Number, required: true, default: 0 },
    paymentId: { type: Schema.Types.ObjectId, ref: 'Payment' },
    renewedAt: { type: Date, required: true, default: Date.now },
    renewedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

membershipRenewalSchema.index({ renewedAt: -1 });

export const MembershipRenewalModel = model<IMembershipRenewal>(
  'MembershipRenewal',
  membershipRenewalSchema,
);
