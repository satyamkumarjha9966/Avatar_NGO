import { z } from 'zod';
import { emailSchema, mobileSchema, panSchema, paginationQuerySchema, objectIdSchema } from './auth.js';

export const donationPaginationQuerySchema = paginationQuerySchema.extend({
  status: z.string().optional(),
  paymentMethod: z.string().optional(),
});

export const createDonationSchema = z.object({
  amountPaise: z.coerce.number().int().positive('Amount must be greater than zero.'),
  purpose: z.string().min(3, 'Purpose is required.'),
  donorDetails: z.object({
    name: z.string().min(2, 'Donor name is required.'),
    email: emailSchema,
    mobile: mobileSchema,
    address: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    postalCode: z.string().optional(),
    country: z.string().default('IN'),
    pan: panSchema,
  }),
  isAnonymous: z.boolean().default(false),
  consentDonorWall: z.boolean().default(false),
  consentCommunication: z.boolean().default(true),
  taxReceiptRequested: z.boolean().default(true),
  campaignId: objectIdSchema.optional(),
});

export const createOfflineDonationSchema = createDonationSchema.extend({
  paymentMethod: z.enum(['cash', 'cheque', 'bank_transfer', 'upi', 'in_kind']),
  offlineReference: z.string().min(1, 'Reference number is required.'),
  notes: z.string().optional(),
  eligibleAmountPaise: z.coerce.number().int().min(0).optional(),
});

export const refundDonationSchema = z.object({
  amountPaise: z.coerce.number().int().positive(),
  reason: z.string().min(5, 'Refund reason is required.'),
});

export const verifyDonationPaymentSchema = z.object({
  paymentId: objectIdSchema,
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
});
