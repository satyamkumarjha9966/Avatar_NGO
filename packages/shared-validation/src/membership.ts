import { z } from 'zod';
import { objectIdSchema, mobileSchema, emailSchema, paginationQuerySchema } from './auth.js';

export const membershipPaginationQuerySchema = paginationQuerySchema.extend({
  status: z.string().optional(),
  planId: objectIdSchema.optional(),
});

const localizedTextSchema = z.object({
  en: z.string().min(1),
  hi: z.string().optional(),
});

export const createMembershipPlanSchema = z.object({
  name: localizedTextSchema,
  description: localizedTextSchema,
  slug: z.string().min(2).max(80).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens.'),
  planType: z.enum(['free', 'paid']),
  duration: z.enum(['annual', 'lifetime', 'custom']),
  durationMonths: z.coerce.number().int().positive().optional(),
  feeAmountPaise: z.coerce.number().int().min(0).default(0),
  benefits: z.object({
    en: z.array(z.string()).default([]),
    hi: z.array(z.string()).default([]),
  }),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().default(0),
}).refine(
  (data) => data.planType !== 'paid' || data.feeAmountPaise > 0,
  { message: 'Paid plans must have a fee greater than zero.', path: ['feeAmountPaise'] },
).refine(
  (data) => data.duration !== 'custom' || (data.durationMonths && data.durationMonths > 0),
  { message: 'Custom duration requires durationMonths.', path: ['durationMonths'] },
);

export const updateMembershipPlanSchema = z.object({
  name: localizedTextSchema.partial().optional(),
  description: localizedTextSchema.partial().optional(),
  slug: z.string().min(2).max(80).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens.').optional(),
  planType: z.enum(['free', 'paid']).optional(),
  duration: z.enum(['annual', 'lifetime', 'custom']).optional(),
  durationMonths: z.coerce.number().int().positive().optional(),
  feeAmountPaise: z.coerce.number().int().min(0).optional(),
  benefits: z.object({
    en: z.array(z.string()).optional(),
    hi: z.array(z.string()).optional(),
  }).optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.coerce.number().int().optional(),
});

const personalInfoSchema = z.object({
  fullName: z.string().min(2, 'Full name is required.'),
  photoUrl: z.string().url().optional(),
  dateOfBirth: z.string().min(1, 'Date of birth is required.'),
  gender: z.enum(['male', 'female', 'other', 'prefer_not_to_say']),
  email: emailSchema,
  mobile: mobileSchema,
  address: z.string().min(5, 'Address is required.'),
  city: z.string().min(2, 'City is required.'),
  state: z.string().min(2, 'State is required.'),
  postalCode: z.string().regex(/^\d{6}$/, 'A valid 6-digit postal code is required.'),
  occupation: z.string().optional(),
  education: z.string().optional(),
  preferredLanguage: z.enum(['en', 'hi']).default('en'),
});

export const createMembershipApplicationSchema = z.object({
  planId: objectIdSchema,
  personalInfo: personalInfoSchema,
  emergencyContact: z.object({
    name: z.string().min(2),
    mobile: mobileSchema,
    relation: z.string().min(2),
  }),
  identityDocument: z.object({
    type: z.enum(['aadhaar', 'pan', 'passport', 'voter_id', 'driving_license', 'other']),
    number: z.string().min(4, 'Identity document number is required.'),
    documentUrl: z.string().url().optional(),
  }),
  supportingDocuments: z.array(z.object({
    name: z.string().min(1),
    url: z.string().url(),
  })).default([]),
  reasonForJoining: z.string().min(10, 'Please provide a reason for joining.'),
  consentGiven: z.literal(true, { errorMap: () => ({ message: 'Consent is required.' }) }),
  declarationAccepted: z.literal(true, { errorMap: () => ({ message: 'Declaration must be accepted.' }) }),
});

export const updateMembershipApplicationSchema = createMembershipApplicationSchema.partial();

export const rejectApplicationSchema = z.object({
  reason: z.string().min(5, 'Rejection reason is required.'),
});

export const requestInfoSchema = z.object({
  note: z.string().min(5, 'Please specify what information is required.'),
});

export const adminNoteSchema = z.object({
  note: z.string().min(1),
});

export const suspendMemberSchema = z.object({
  reason: z.string().min(5, 'Suspension reason is required.'),
});

export const cancelMemberSchema = z.object({
  reason: z.string().min(5, 'Cancellation reason is required.'),
});

export const createRenewalSchema = z.object({
  planId: objectIdSchema.optional(),
});

export const verifyRazorpayPaymentSchema = z.object({
  paymentId: objectIdSchema,
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
});

export const createPaymentOrderSchema = z.object({
  applicationId: objectIdSchema.optional(),
  renewalId: objectIdSchema.optional(),
}).refine((d) => d.applicationId || d.renewalId, {
  message: 'Either applicationId or renewalId is required.',
});
