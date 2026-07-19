import { Schema, model, type Document } from 'mongoose';
import type { NotificationCategory, NotificationChannel } from '@avataar/shared-types';

export interface INotificationTemplate extends Document {
  key: string;
  name: string;
  category: NotificationCategory;
  channels: NotificationChannel[];
  subject: string;
  bodyTemplate: string;
  whatsappTemplate?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const notificationTemplateSchema = new Schema<INotificationTemplate>(
  {
    key: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    category: {
      type: String,
      enum: ['donation', 'membership', 'volunteer', 'finance', 'system', 'general'],
      required: true,
    },
    channels: [{
      type: String,
      enum: ['in_app', 'email', 'whatsapp'],
    }],
    subject: { type: String, required: true },
    bodyTemplate: { type: String, required: true },
    whatsappTemplate: { type: String },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const NotificationTemplateModel = model<INotificationTemplate>(
  'NotificationTemplate',
  notificationTemplateSchema,
);
