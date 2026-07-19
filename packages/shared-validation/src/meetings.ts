import { z } from 'zod';
import { paginationQuerySchema, objectIdSchema } from './auth.js';

export const meetingsPaginationSchema = paginationQuerySchema.extend({
  status: z.enum(['scheduled', 'in_progress', 'completed', 'cancelled']).optional(),
  isRestricted: z.coerce.boolean().optional(),
});

export const meetingAttendeeSchema = z.object({
  name: z.string().min(2, 'Attendee name is required.'),
  email: z.string().email().optional(),
  role: z.string().optional(),
});

export const createMeetingSchema = z.object({
  title: z.string().min(2, 'Meeting title is required.'),
  date: z.coerce.date(),
  location: z.string().optional(),
  status: z.enum(['scheduled', 'in_progress', 'completed', 'cancelled']).default('scheduled'),
  attendees: z.array(meetingAttendeeSchema).default([]),
  isRestricted: z.boolean().default(false),
  description: z.string().optional(),
});

export const updateMeetingSchema = createMeetingSchema.partial();

export const createMeetingAgendaSchema = z.object({
  title: z.string().min(2, 'Agenda title is required.'),
  description: z.string().optional(),
  sortOrder: z.coerce.number().int().min(0).default(0),
  durationMinutes: z.coerce.number().int().positive().optional(),
  presenter: z.string().optional(),
});

export const updateMeetingAgendaSchema = createMeetingAgendaSchema.partial();

export const createMeetingMinuteSchema = z.object({
  content: z.string().min(10, 'Minutes content is required.'),
  recordedBy: z.string().optional(),
  recordedAt: z.coerce.date().optional(),
});

export const updateMeetingMinuteSchema = createMeetingMinuteSchema.partial();

export const createMeetingDecisionSchema = z.object({
  title: z.string().min(2, 'Decision title is required.'),
  description: z.string().optional(),
  decidedAt: z.coerce.date().optional(),
  status: z.enum(['approved', 'deferred', 'rejected']).default('approved'),
});

export const updateMeetingDecisionSchema = createMeetingDecisionSchema.partial();

export const createMeetingActionItemSchema = z.object({
  title: z.string().min(2, 'Action item title is required.'),
  description: z.string().optional(),
  assignedTo: z.string().optional(),
  dueDate: z.coerce.date().optional(),
  status: z.enum(['open', 'in_progress', 'completed', 'cancelled']).default('open'),
});

export const updateMeetingActionItemSchema = createMeetingActionItemSchema.partial();

export const createGovernanceDocumentSchema = z.object({
  title: z.string().min(2, 'Document title is required.'),
  documentType: z.string().min(2, 'Document type is required.'),
  description: z.string().optional(),
  fileUrl: z.string().url().optional(),
  fileName: z.string().optional(),
  isRestricted: z.boolean().default(false),
  meetingId: objectIdSchema.optional(),
});

export const updateGovernanceDocumentSchema = createGovernanceDocumentSchema.partial();
