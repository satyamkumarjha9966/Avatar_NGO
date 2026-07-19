import { z } from 'zod';
import { objectIdSchema, paginationQuerySchema } from './auth.js';
import { localizedStringSchema, localizedHtmlSchema } from './cms.js';

const milestoneSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  targetDate: z.string().optional(),
  completedAt: z.string().optional(),
});

const impactMetricSchema = z.object({
  name: z.string().min(1),
  value: z.coerce.number(),
  unit: z.string().optional(),
  period: z.string().optional(),
});

export const createProgramSchema = z.object({
  name: localizedStringSchema,
  slug: z.string().min(2).max(80).regex(/^[a-z0-9-]+$/),
  summary: localizedStringSchema,
  description: localizedHtmlSchema,
  coverImageUrl: z.string().url().optional(),
  category: z.string().optional(),
  isFeatured: z.boolean().default(false),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  milestones: z.array(milestoneSchema).default([]),
  impactMetrics: z.array(impactMetricSchema).default([]),
  seoTitle: z.string().optional(),
  seoDescription: z.string().optional(),
});

export const updateProgramSchema = createProgramSchema.partial();

export const programPaginationSchema = paginationQuerySchema.extend({
  status: z.enum(['draft', 'published', 'archived']).optional(),
  featured: z.coerce.boolean().optional(),
});

export const createProjectSchema = z.object({
  programId: objectIdSchema,
  name: localizedStringSchema,
  description: localizedHtmlSchema,
  status: z.enum(['planned', 'in_progress', 'completed', 'on_hold']).default('planned'),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  budgetPaise: z.coerce.number().int().min(0).optional(),
  milestones: z.array(milestoneSchema).default([]),
});

export const updateProjectSchema = createProjectSchema.omit({ programId: true }).partial();

export const createActivitySchema = z.object({
  programId: objectIdSchema,
  projectId: objectIdSchema.optional(),
  title: localizedStringSchema,
  description: localizedHtmlSchema,
  status: z.enum(['scheduled', 'in_progress', 'completed', 'cancelled']).default('scheduled'),
  scheduledAt: z.string().optional(),
  completedAt: z.string().optional(),
  location: z.string().optional(),
  participantCount: z.coerce.number().int().min(0).optional(),
});

export const updateActivitySchema = createActivitySchema.omit({ programId: true }).partial();

export const createBeneficiarySchema = z.object({
  fullName: z.string().min(2),
  dateOfBirth: z.string().optional(),
  gender: z.enum(['male', 'female', 'other']).optional(),
  mobile: z.string().optional(),
  email: z.string().email().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  postalCode: z.string().optional(),
  programId: objectIdSchema.optional(),
  aadhaar: z.string().regex(/^\d{12}$/, 'Aadhaar must be 12 digits.').optional(),
  bankAccount: z.string().min(6).max(18).optional(),
  bankIfsc: z.string().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/).optional(),
  bankName: z.string().optional(),
  status: z.enum(['active', 'inactive', 'graduated']).default('active'),
  enrolledAt: z.string().optional(),
  notes: z.string().optional(),
});

export const updateBeneficiarySchema = createBeneficiarySchema.partial();

export const beneficiaryPaginationSchema = paginationQuerySchema.extend({
  status: z.enum(['active', 'inactive', 'graduated']).optional(),
  programId: objectIdSchema.optional(),
});

export const createAssistanceRecordSchema = z.object({
  beneficiaryId: objectIdSchema,
  programId: objectIdSchema.optional(),
  projectId: objectIdSchema.optional(),
  type: z.enum(['financial', 'material', 'training', 'healthcare', 'education', 'other']),
  description: z.string().min(1),
  amountPaise: z.coerce.number().int().min(0).optional(),
  quantity: z.coerce.number().min(0).optional(),
  unit: z.string().optional(),
  providedAt: z.string().min(1),
  notes: z.string().optional(),
});

export const assistancePaginationSchema = paginationQuerySchema.extend({
  beneficiaryId: objectIdSchema.optional(),
  programId: objectIdSchema.optional(),
});
