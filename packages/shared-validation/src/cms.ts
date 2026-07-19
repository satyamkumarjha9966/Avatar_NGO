import { z } from 'zod';
import { paginationQuerySchema as basePaginationQuerySchema } from './auth.js';

export const localizedStringSchema = z.object({
  en: z.string().min(1),
  hi: z.string().optional(),
});

export const localizedHtmlSchema = z.object({
  en: z.string().min(1),
  hi: z.string().optional(),
});

export const seoSchema = z.object({
  title: localizedStringSchema.optional(),
  description: localizedStringSchema.optional(),
  keywords: z.array(z.string()).optional(),
  canonicalUrl: z.string().url().optional(),
});

export const cmsStatusSchema = z.enum(['draft', 'published', 'archived']);

export const cmsPaginationQuerySchema = basePaginationQuerySchema.extend({
  status: cmsStatusSchema.optional(),
  language: z.enum(['en', 'hi']).optional(),
});

export const updateOrganizationSettingsSchema = z.object({
  name: localizedStringSchema.optional(),
  tagline: localizedStringSchema.optional(),
  logoUrl: z.string().url().optional().or(z.literal('')),
  faviconUrl: z.string().url().optional().or(z.literal('')),
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  address: localizedStringSchema.optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  postalCode: z.string().optional(),
  country: z.string().optional(),
  pan: z.string().optional(),
  registrationNumber: z.string().optional(),
  eightyGNumber: z.string().optional(),
  socialLinks: z.object({
    facebook: z.string().url().optional().or(z.literal('')),
    twitter: z.string().url().optional().or(z.literal('')),
    instagram: z.string().url().optional().or(z.literal('')),
    linkedin: z.string().url().optional().or(z.literal('')),
    youtube: z.string().url().optional().or(z.literal('')),
  }).optional(),
  footerText: localizedStringSchema.optional(),
});

export const createCmsPageSchema = z.object({
  pageType: z.enum([
    'custom', 'about', 'mission', 'vision', 'goals', 'our_story',
    'membership', 'donation', 'volunteer', 'partner', 'policies',
    'financial_transparency', 'contact',
  ]),
  slug: z.string().min(1).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: localizedStringSchema,
  content: localizedHtmlSchema,
  excerpt: localizedStringSchema.optional(),
  featuredImage: z.string().url().optional().or(z.literal('')),
  seo: seoSchema.optional(),
  status: cmsStatusSchema.default('draft'),
});

export const updateCmsPageSchema = createCmsPageSchema.partial();

export const createBlogPostSchema = z.object({
  slug: z.string().min(1).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: localizedStringSchema,
  content: localizedHtmlSchema,
  excerpt: localizedStringSchema,
  featuredImage: z.string().url().optional().or(z.literal('')),
  author: z.string().optional(),
  tags: z.array(z.string()).optional(),
  seo: seoSchema.optional(),
  status: cmsStatusSchema.default('draft'),
});

export const createNewsPostSchema = createBlogPostSchema;

export const createTeamMemberSchema = z.object({
  name: localizedStringSchema,
  role: localizedStringSchema,
  bio: localizedHtmlSchema.optional(),
  photoUrl: z.string().url().optional().or(z.literal('')),
  email: z.string().email().optional().or(z.literal('')),
  memberType: z.enum(['management', 'board', 'team']).default('team'),
  sortOrder: z.number().int().default(0),
  isPublished: z.boolean().default(true),
});

export const createFaqSchema = z.object({
  question: localizedStringSchema,
  answer: localizedHtmlSchema,
  category: z.string().default('general'),
  sortOrder: z.number().int().default(0),
  isPublished: z.boolean().default(true),
});

export const createTestimonialSchema = z.object({
  name: localizedStringSchema,
  role: localizedStringSchema.optional(),
  content: localizedStringSchema,
  photoUrl: z.string().url().optional().or(z.literal('')),
  rating: z.number().int().min(1).max(5).optional(),
  isPublished: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
});

export const createGallerySchema = z.object({
  title: localizedStringSchema,
  description: localizedStringSchema.optional(),
  coverImage: z.string().url().optional().or(z.literal('')),
  images: z.array(z.object({
    url: z.string().url(),
    caption: localizedStringSchema.optional(),
    sortOrder: z.number().int().default(0),
  })).default([]),
  isPublished: z.boolean().default(true),
});

export const createSuccessStorySchema = z.object({
  slug: z.string().min(1).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: localizedStringSchema,
  content: localizedHtmlSchema,
  excerpt: localizedStringSchema,
  featuredImage: z.string().url().optional().or(z.literal('')),
  program: z.string().optional(),
  beneficiaryName: z.string().optional(),
  seo: seoSchema.optional(),
  status: cmsStatusSchema.default('draft'),
});
