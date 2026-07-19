import { createHmac } from 'node:crypto';
import Razorpay from 'razorpay';
import { env } from '../../config/env.js';
import { AppError } from '../../middleware/error-handler.js';
import { PaymentModel } from './payment.model.js';
import type { Types } from 'mongoose';

export function isRazorpayMockMode(): boolean {
  return env.RAZORPAY_KEY_SECRET === 'replace_me' || env.RAZORPAY_KEY_ID === 'rzp_test_replace_me';
}

function getRazorpayClient(): Razorpay | null {
  if (isRazorpayMockMode()) return null;
  return new Razorpay({
    key_id: env.RAZORPAY_KEY_ID,
    key_secret: env.RAZORPAY_KEY_SECRET,
  });
}

export function verifyRazorpaySignature(
  orderId: string,
  paymentId: string,
  signature: string,
): boolean {
  if (isRazorpayMockMode()) {
    return signature === `mock_${orderId}_${paymentId}`;
  }
  const body = `${orderId}|${paymentId}`;
  const expected = createHmac('sha256', env.RAZORPAY_KEY_SECRET).update(body).digest('hex');
  return expected === signature;
}

export async function createRazorpayOrder(
  amountPaise: number,
  receipt: string,
  notes: Record<string, string>,
): Promise<{ orderId: string; mockMode: boolean }> {
  if (amountPaise <= 0) {
    throw new AppError(400, 'Payment amount must be greater than zero.', 'INVALID_AMOUNT');
  }

  const client = getRazorpayClient();
  if (!client) {
    const mockOrderId = `order_mock_${Date.now()}`;
    return { orderId: mockOrderId, mockMode: true };
  }

  const order = await client.orders.create({
    amount: amountPaise,
    currency: env.RAZORPAY_DEFAULT_CURRENCY,
    receipt,
    notes,
  });

  return { orderId: order.id, mockMode: false };
}

export async function createEntityPayment(input: {
  entityType: 'membership_application' | 'membership_renewal' | 'donation';
  entityId: Types.ObjectId;
  userId?: Types.ObjectId;
  amountPaise: number;
  receipt: string;
  notes: Record<string, string>;
}) {
  const { orderId, mockMode } = await createRazorpayOrder(
    input.amountPaise,
    input.receipt,
    input.notes,
  );

  const payment = await PaymentModel.create({
    entityType: input.entityType,
    entityId: input.entityId,
    userId: input.userId,
    amountPaise: input.amountPaise,
    currency: env.RAZORPAY_DEFAULT_CURRENCY,
    status: 'pending',
    razorpayOrderId: orderId,
    metadata: { mockMode },
  });

  return { payment, orderId, mockMode };
}

export async function createMembershipPayment(input: {
  entityType: 'membership_application' | 'membership_renewal';
  entityId: Types.ObjectId;
  userId?: Types.ObjectId;
  amountPaise: number;
  receipt: string;
  notes: Record<string, string>;
}) {
  return createEntityPayment(input);
}

export async function markPaymentSuccessful(
  paymentId: string,
  razorpayPaymentId: string,
  razorpaySignature: string,
) {
  const payment = await PaymentModel.findById(paymentId);
  if (!payment) {
    throw new AppError(404, 'Payment not found.', 'PAYMENT_NOT_FOUND');
  }
  if (payment.status === 'successful') {
    return payment;
  }

  if (!payment.razorpayOrderId) {
    throw new AppError(400, 'Payment order is missing.', 'INVALID_PAYMENT');
  }

  const valid = verifyRazorpaySignature(
    payment.razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
  );
  if (!valid) {
    throw new AppError(400, 'Payment signature verification failed.', 'PAYMENT_VERIFICATION_FAILED');
  }

  payment.status = 'successful';
  payment.razorpayPaymentId = razorpayPaymentId;
  payment.razorpaySignature = razorpaySignature;
  payment.paidAt = new Date();
  await payment.save();
  return payment;
}
