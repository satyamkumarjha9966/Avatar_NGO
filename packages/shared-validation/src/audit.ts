import { z } from 'zod';
import { paginationQuerySchema } from './auth.js';

export const auditQuerySchema = paginationQuerySchema.extend({
  action: z.string().optional(),
  entityType: z.string().optional(),
  actorEmail: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
});

export type AuditQuery = z.infer<typeof auditQuerySchema>;
