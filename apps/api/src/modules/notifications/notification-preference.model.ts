import { Schema, model, type Document, type Types } from 'mongoose';
import type { NotificationCategory } from '@avataar/shared-types';

export interface INotificationPreference extends Document {
  userId: Types.ObjectId;
  emailEnabled: boolean;
  whatsappEnabled: boolean;
  inAppEnabled: boolean;
  categoryPreferences: Partial<Record<NotificationCategory, boolean>>;
  createdAt: Date;
  updatedAt: Date;
}

const notificationPreferenceSchema = new Schema<INotificationPreference>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    emailEnabled: { type: Boolean, default: true },
    whatsappEnabled: { type: Boolean, default: true },
    inAppEnabled: { type: Boolean, default: true },
    categoryPreferences: {
      type: Map,
      of: Boolean,
      default: {},
    },
  },
  { timestamps: true },
);

export const NotificationPreferenceModel = model<INotificationPreference>(
  'NotificationPreference',
  notificationPreferenceSchema,
);
