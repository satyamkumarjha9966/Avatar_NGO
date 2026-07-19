import { Schema, model, type Document, type Types } from 'mongoose';
import type { NotificationCategory, NotificationDeliveryStatus } from '@avataar/shared-types';

export interface INotification extends Document {
  userId: Types.ObjectId;
  title: string;
  body: string;
  category: NotificationCategory;
  type: string;
  status: NotificationDeliveryStatus;
  readAt?: Date;
  metadata?: Record<string, unknown>;
  entityType?: string;
  entityId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    body: { type: String, required: true },
    category: {
      type: String,
      enum: ['donation', 'membership', 'volunteer', 'finance', 'system', 'general'],
      default: 'general',
      index: true,
    },
    type: { type: String, required: true, index: true },
    status: {
      type: String,
      enum: ['pending', 'sent', 'failed', 'read'],
      default: 'sent',
      index: true,
    },
    readAt: { type: Date },
    metadata: { type: Schema.Types.Mixed },
    entityType: { type: String },
    entityId: { type: String },
  },
  { timestamps: true },
);

notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, status: 1 });

export const NotificationModel = model<INotification>('Notification', notificationSchema);
