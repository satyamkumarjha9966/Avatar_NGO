import { z } from 'zod';
import { objectIdSchema, paginationQuerySchema } from './auth.js';

const localizedSchema = z.object({ en: z.string().min(1), hi: z.string().optional() });

export const createCampaignSchema = z.object({
  name: localizedSchema,
  slug: z.string().min(2).max(80).regex(/^[a-z0-9-]+$/),
  summary: localizedSchema,
  story: localizedSchema,
  coverImageUrl: z.string().url().optional(),
  gallery: z.array(z.string().url()).default([]),
  videoUrl: z.string().url().optional(),
  targetAmountPaise: z.coerce.number().int().positive(),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  isFeatured: z.boolean().default(false),
  milestones: z.array(z.object({
    title: z.string().min(1),
    targetAmountPaise: z.coerce.number().int().positive(),
  })).default([]),
  seoTitle: z.string().optional(),
  seoDescription: z.string().optional(),
});

export const updateCampaignSchema = createCampaignSchema.partial();

export const createCampaignUpdateSchema = z.object({
  title: localizedSchema,
  content: localizedSchema,
});

export const campaignPaginationSchema = paginationQuerySchema.extend({
  status: z.string().optional(),
  featured: z.coerce.boolean().optional(),
});

export const campaignDonationSchema = z.object({
  campaignId: objectIdSchema,
});
