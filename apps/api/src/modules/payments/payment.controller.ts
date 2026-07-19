import type { Request, Response } from 'express';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { verifyRazorpayPaymentSchema } from '@avataar/shared-validation';
import { env } from '../../config/env.js';
import { sendSuccess } from '../../shared/response.js';
import { markPaymentSuccessful, isRazorpayMockMode } from './razorpay.service.js';
import { PaymentWebhookModel } from './payment-webhook.model.js';
import { PaymentModel } from './payment.model.js';
import { completeApplicationPayment } from '../membership/membership-application.service.js';
import { completeRenewalPayment } from '../membership/member.service.js';
import { completeDonationPayment } from '../donations/donation.service.js';
import { AppError } from '../../middleware/error-handler.js';
import { logger } from '../../config/logger.js';

export async function verifyPaymentHandler(req: Request, res: Response) {
  const data = verifyRazorpayPaymentSchema.parse(req.body);
  const payment = await markPaymentSuccessful(
    data.paymentId,
    data.razorpayPaymentId,
    data.razorpaySignature,
  );

  let result: unknown = { payment: { id: payment._id.toString(), status: payment.status } };

  if (payment.entityType === 'membership_application') {
    result = await completeApplicationPayment(
      payment.entityId.toString(),
      payment._id.toString(),
      req,
    );
  } else if (payment.entityType === 'membership_renewal') {
    const member = await completeRenewalPayment(
      payment.entityId.toString(),
      payment._id.toString(),
      req,
    );
    result = { member };
  } else if (payment.entityType === 'donation') {
    const donation = await completeDonationPayment(
      payment.entityId.toString(),
      payment._id.toString(),
      req,
    );
    result = { donation };
  }

  sendSuccess(res, result, 'Payment verified successfully.');
}

function verifyWebhookSignature(body: string, signature: string): boolean {
  if (isRazorpayMockMode()) return true;
  const expected = createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET).update(body).digest('hex');
  try {
    return timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  } catch {
    return false;
  }
}

export async function razorpayWebhookHandler(req: Request, res: Response) {
  const signature = req.headers['x-razorpay-signature'] as string | undefined;
  const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : (typeof req.body === 'string' ? req.body : JSON.stringify(req.body));

  if (!signature || !verifyWebhookSignature(rawBody, signature)) {
    throw new AppError(400, 'Invalid webhook signature.', 'WEBHOOK_SIGNATURE_INVALID');
  }

  const payload = JSON.parse(rawBody) as Record<string, unknown>;
  const eventId = (payload.event_id ?? payload.id ?? `evt_${Date.now()}`) as string;

  const existing = await PaymentWebhookModel.findOne({ eventId });
  if (existing) {
    sendSuccess(res, { processed: false, reason: 'duplicate' }, 'Webhook already processed.');
    return;
  }

  await PaymentWebhookModel.create({
    eventId,
    eventType: payload.event ?? 'unknown',
    payload,
  });

  if (payload.event === 'payment.captured' || payload.event === 'order.paid') {
    const paymentEntity = (payload.payload as { payment?: { entity?: { order_id?: string; id?: string } } })?.payment?.entity;
    const orderId = paymentEntity?.order_id;
    const paymentId = paymentEntity?.id;

    if (orderId && paymentId) {
      const payment = await PaymentModel.findOne({ razorpayOrderId: orderId });
      if (payment && payment.status !== 'successful') {
        payment.status = 'successful';
        payment.razorpayPaymentId = paymentId;
        payment.paidAt = new Date();
        await payment.save();

        const mockReq = req;
        if (payment.entityType === 'donation') {
          await completeDonationPayment(payment.entityId.toString(), payment._id.toString(), mockReq);
        } else if (payment.entityType === 'membership_application') {
          await completeApplicationPayment(payment.entityId.toString(), payment._id.toString(), mockReq);
        } else if (payment.entityType === 'membership_renewal') {
          await completeRenewalPayment(payment.entityId.toString(), payment._id.toString(), mockReq);
        }
      }
    }
  }

  logger.info({ eventId, event: payload.event }, 'Razorpay webhook processed');
  sendSuccess(res, { processed: true }, 'Webhook processed.');
}
