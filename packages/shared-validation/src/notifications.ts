import { z } from 'zod';
import { paginationQuerySchema, objectIdSchema } from './auth.js';

export const notificationPaginationQuerySchema = paginationQuerySchema.extend({
  category: z.string().optional(),
  unreadOnly: z
    .union([z.boolean(), z.string()])
    .transform((val) => val === true || val === 'true')
    .optional(),
});

export const markNotificationsReadSchema = z.object({
  ids: z.array(objectIdSchema).min(1).optional(),
  all: z.boolean().optional(),
}).refine((data) => data.all || (data.ids && data.ids.length > 0), {
  message: 'Provide notification ids or set all to true.',
});

export const updateNotificationPreferencesSchema = z.object({
  emailEnabled: z.boolean().optional(),
  whatsappEnabled: z.boolean().optional(),
  inAppEnabled: z.boolean().optional(),
  categoryPreferences: z
    .record(
      z.enum(['donation', 'membership', 'volunteer', 'finance', 'system', 'general']),
      z.boolean(),
    )
    .optional(),
});

export const createNotificationTemplateSchema = z.object({
  key: z.string().min(2).regex(/^[a-z0-9._-]+$/),
  name: z.string().min(2),
  category: z.enum(['donation', 'membership', 'volunteer', 'finance', 'system', 'general']),
  channels: z.array(z.enum(['in_app', 'email', 'whatsapp'])).min(1),
  subject: z.string().min(1),
  bodyTemplate: z.string().min(1),
  whatsappTemplate: z.string().optional(),
  isActive: z.boolean().default(true),
});
