import { z } from 'zod';
import { objectIdSchema, mobileSchema, emailSchema, paginationQuerySchema } from './auth.js';

export const volunteerPaginationQuerySchema = paginationQuerySchema.extend({
  status: z.string().optional(),
  opportunityId: objectIdSchema.optional(),
});

const volunteerPersonalInfoSchema = z.object({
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

export const createVolunteerApplicationSchema = z.object({
  personalInfo: volunteerPersonalInfoSchema,
  emergencyContact: z.object({
    name: z.string().min(2),
    mobile: mobileSchema,
    relation: z.string().min(2),
  }),
  skills: z.array(z.string().min(1)).min(1, 'At least one skill is required.'),
  availability: z.string().min(2, 'Availability is required.'),
  motivation: z.string().min(10, 'Please describe your motivation.'),
  consentGiven: z.literal(true, { errorMap: () => ({ message: 'Consent is required.' }) }),
  declarationAccepted: z.literal(true, { errorMap: () => ({ message: 'Declaration must be accepted.' }) }),
});

export const rejectVolunteerApplicationSchema = z.object({
  reason: z.string().min(5, 'Rejection reason is required.'),
});

export const volunteerAdminNoteSchema = z.object({
  note: z.string().min(1),
});

const localizedTextSchema = z.object({
  en: z.string().min(1),
  hi: z.string().optional(),
});

export const createVolunteerOpportunitySchema = z.object({
  title: localizedTextSchema,
  description: localizedTextSchema,
  location: z.string().min(2),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  slots: z.coerce.number().int().positive(),
  skillsRequired: z.array(z.string()).default([]),
  status: z.enum(['draft', 'open']).default('open'),
});

export const updateVolunteerOpportunitySchema = createVolunteerOpportunitySchema.partial();

export const assignVolunteerSchema = z.object({
  opportunityId: objectIdSchema,
  volunteerId: objectIdSchema,
  notes: z.string().optional(),
});

export const recordAttendanceSchema = z.object({
  assignmentId: objectIdSchema,
  date: z.string().min(1),
  checkInTime: z.string().optional(),
  checkOutTime: z.string().optional(),
  hoursLogged: z.coerce.number().min(0).default(0),
  status: z.enum(['present', 'absent', 'partial']).default('present'),
  notes: z.string().optional(),
});

export const logVolunteerHoursSchema = z.object({
  volunteerId: objectIdSchema,
  hours: z.coerce.number().positive('Hours must be greater than zero.'),
  note: z.string().optional(),
});
