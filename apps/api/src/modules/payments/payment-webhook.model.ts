import { Schema, model, type Document } from 'mongoose';

export interface IPaymentWebhook extends Document {
  eventId: string;
  eventType: string;
  payload: Record<string, unknown>;
  processedAt: Date;
  createdAt: Date;
}

const paymentWebhookSchema = new Schema<IPaymentWebhook>(
  {
    eventId: { type: String, required: true, unique: true, index: true },
    eventType: { type: String, required: true },
    payload: { type: Schema.Types.Mixed, required: true },
    processedAt: { type: Date, default: Date.now },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const PaymentWebhookModel = model<IPaymentWebhook>('PaymentWebhook', paymentWebhookSchema);
