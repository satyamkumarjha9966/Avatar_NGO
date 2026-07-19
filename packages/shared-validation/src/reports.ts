import { z } from 'zod';

export const reportFilterSchema = z.object({
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  financialYear: z.string().optional(),
});

export type ReportFilter = z.infer<typeof reportFilterSchema>;

export const reportExportTypeSchema = z.enum(['donations', 'members', 'expenses']);
