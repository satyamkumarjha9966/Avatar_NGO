import type { Request } from 'express';
import { Types } from 'mongoose';
import {
  createVolunteerApplicationSchema,
  rejectVolunteerApplicationSchema,
  volunteerAdminNoteSchema,
  volunteerPaginationQuerySchema,
  createVolunteerOpportunitySchema,
  updateVolunteerOpportunitySchema,
  assignVolunteerSchema,
  recordAttendanceSchema,
  logVolunteerHoursSchema,
} from '@avataar/shared-validation';
import { AppError } from '../../middleware/error-handler.js';
import { auditFromRequest, createAuditLog } from '../audit/audit.service.js';
import { UserModel } from '../users/user.model.js';
import { RoleModel } from '../roles/role.model.js';
import { env } from '../../config/env.js';
import { buildPaginationMeta } from '../../shared/mappers.js';
import { generateVolunteerApplicationNumber, generateVolunteerNumber } from '../sequence/sequence.service.js';
import { VolunteerApplicationModel } from './volunteer-application.model.js';
import { VolunteerModel } from './volunteer.model.js';
import { VolunteerOpportunityModel } from './volunteer-opportunity.model.js';
import { VolunteerAssignmentModel } from './volunteer-assignment.model.js';
import { VolunteerAttendanceModel } from './volunteer-attendance.model.js';
import {
  toApplicationDto,
  toVolunteerDto,
  toOpportunityDto,
  toAssignmentDto,
  toAttendanceDto,
} from './volunteer.mappers.js';

async function addApplicationStatusHistory(
  application: InstanceType<typeof VolunteerApplicationModel>,
  status: string,
  actorId?: string,
  note?: string,
) {
  application.statusHistory.push({
    status,
    note,
    actorId: actorId ? new Types.ObjectId(actorId) : undefined,
    createdAt: new Date(),
  });
}

async function assignVolunteerRole(userId: Types.ObjectId) {
  const volunteerRole = await RoleModel.findOne({ name: 'volunteer' });
  if (!volunteerRole) return;
  await UserModel.findByIdAndUpdate(userId, { $addToSet: { roles: volunteerRole._id } });
}

async function syncOpportunityStatus(opportunityId: Types.ObjectId) {
  const opportunity = await VolunteerOpportunityModel.findById(opportunityId);
  if (!opportunity || ['closed', 'completed'].includes(opportunity.status)) return;

  if (opportunity.assignedCount >= opportunity.slots) {
    opportunity.status = 'full';
  } else if (opportunity.status === 'full') {
    opportunity.status = 'open';
  }
  await opportunity.save();
}

// ─── Applications ───────────────────────────────────────────────────────────

export async function listApplications(query: unknown) {
  const { page, limit, search, status } = volunteerPaginationQuerySchema.parse(query);
  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;
  if (search) {
    filter.$or = [
      { applicationNumber: { $regex: search, $options: 'i' } },
      { 'personalInfo.fullName': { $regex: search, $options: 'i' } },
      { 'personalInfo.email': { $regex: search, $options: 'i' } },
    ];
  }
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    VolunteerApplicationModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    VolunteerApplicationModel.countDocuments(filter),
  ]);
  return {
    items: items.map(toApplicationDto),
    meta: buildPaginationMeta(page, limit, total),
  };
}

export async function getMyApplications(userId: string) {
  const apps = await VolunteerApplicationModel.find({ userId }).sort({ createdAt: -1 });
  return apps.map(toApplicationDto);
}

export async function getApplicationById(id: string, req: Request) {
  const app = await VolunteerApplicationModel.findById(id);
  if (!app) throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');

  const isOwner = req.user?.id === app.userId?.toString();
  const isAdmin = req.user?.permissions.some((p) =>
    ['volunteers.view', 'volunteers.review'].includes(p),
  );
  if (!isOwner && !isAdmin) {
    throw new AppError(403, 'Access denied.', 'FORBIDDEN');
  }
  return toApplicationDto(app);
}

export async function submitApplication(input: unknown, req: Request) {
  const data = createVolunteerApplicationSchema.parse(input);
  const applicationNumber = await generateVolunteerApplicationNumber();

  const app = await VolunteerApplicationModel.create({
    applicationNumber,
    userId: req.user?.id ? new Types.ObjectId(req.user.id) : undefined,
    status: 'submitted',
    personalInfo: {
      ...data.personalInfo,
      dateOfBirth: new Date(data.personalInfo.dateOfBirth),
    },
    emergencyContact: data.emergencyContact,
    skills: data.skills,
    availability: data.availability,
    motivation: data.motivation,
    consentGiven: data.consentGiven,
    declarationAccepted: data.declarationAccepted,
    submittedAt: new Date(),
    statusHistory: [{
      status: 'submitted',
      actorId: req.user?.id ? new Types.ObjectId(req.user.id) : undefined,
      createdAt: new Date(),
    }],
  });

  await createAuditLog(auditFromRequest(req, {
    action: 'volunteer_application.submit',
    entityType: 'VolunteerApplication',
    entityId: app._id.toString(),
  }));

  return toApplicationDto(app);
}

export async function startApplicationReview(id: string, req: Request) {
  const app = await VolunteerApplicationModel.findById(id);
  if (!app) throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');
  if (app.status !== 'submitted') {
    throw new AppError(400, 'Only submitted applications can be reviewed.', 'INVALID_STATUS');
  }

  app.status = 'under_review';
  app.reviewedAt = new Date();
  await addApplicationStatusHistory(app, 'under_review', req.user?.id);
  await app.save();

  await createAuditLog(auditFromRequest(req, {
    action: 'volunteer_application.review',
    entityType: 'VolunteerApplication',
    entityId: app._id.toString(),
  }));

  return toApplicationDto(app);
}

export async function approveApplication(id: string, req: Request) {
  const app = await VolunteerApplicationModel.findById(id);
  if (!app) throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');
  if (!['under_review', 'submitted'].includes(app.status)) {
    throw new AppError(400, 'Application cannot be approved in current status.', 'INVALID_STATUS');
  }

  const volunteer = await activateVolunteerFromApplication(app, req);
  app.status = 'approved';
  app.approvedAt = new Date();
  app.volunteerId = volunteer._id;
  await addApplicationStatusHistory(app, 'approved', req.user?.id);
  await app.save();

  await createAuditLog(auditFromRequest(req, {
    action: 'volunteer_application.approve',
    entityType: 'VolunteerApplication',
    entityId: app._id.toString(),
    afterSummary: volunteer.volunteerNumber,
  }));

  return { application: toApplicationDto(app), volunteer: toVolunteerDto(volunteer) };
}

export async function rejectApplication(id: string, input: unknown, req: Request) {
  const { reason } = rejectVolunteerApplicationSchema.parse(input);
  const app = await VolunteerApplicationModel.findById(id);
  if (!app) throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');
  if (['approved', 'rejected', 'cancelled'].includes(app.status)) {
    throw new AppError(400, 'Application cannot be rejected in current status.', 'INVALID_STATUS');
  }

  app.status = 'rejected';
  app.rejectedAt = new Date();
  app.rejectionReason = reason;
  await addApplicationStatusHistory(app, 'rejected', req.user?.id, reason);
  await app.save();

  await createAuditLog(auditFromRequest(req, {
    action: 'volunteer_application.reject',
    entityType: 'VolunteerApplication',
    entityId: app._id.toString(),
    reason,
  }));

  return toApplicationDto(app);
}

export async function addApplicationNote(id: string, input: unknown, req: Request) {
  const { note } = volunteerAdminNoteSchema.parse(input);
  const app = await VolunteerApplicationModel.findById(id);
  if (!app) throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');

  app.adminNotes.push({
    note,
    authorId: new Types.ObjectId(req.user!.id),
    createdAt: new Date(),
  });
  await app.save();
  return toApplicationDto(app);
}

async function activateVolunteerFromApplication(
  app: InstanceType<typeof VolunteerApplicationModel>,
  req: Request,
) {
  if (app.volunteerId) {
    const existing = await VolunteerModel.findById(app.volunteerId);
    if (existing) return existing;
  }

  let userId = app.userId;
  if (!userId) {
    const existingUser = await UserModel.findOne({ email: app.personalInfo.email });
    if (existingUser) {
      userId = existingUser._id;
    } else {
      throw new AppError(400, 'Applicant must have a user account before approval.', 'USER_REQUIRED');
    }
  }

  const existingVolunteer = await VolunteerModel.findOne({ userId, status: 'active' });
  if (existingVolunteer) {
    throw new AppError(409, 'User is already an active volunteer.', 'VOLUNTEER_EXISTS');
  }

  const volunteerNumber = await generateVolunteerNumber(env.VOLUNTEER_ID_PREFIX);
  const volunteer = await VolunteerModel.create({
    volunteerNumber,
    userId,
    applicationId: app._id,
    status: 'active',
    personalInfo: app.personalInfo,
    skills: app.skills,
    availability: app.availability,
    totalHoursLogged: 0,
    joinedAt: new Date(),
    statusHistory: [{
      status: 'active',
      actorId: req.user?.id ? new Types.ObjectId(req.user.id) : undefined,
      createdAt: new Date(),
    }],
  });

  await assignVolunteerRole(userId);
  return volunteer;
}

// ─── Volunteers ─────────────────────────────────────────────────────────────

export async function listVolunteers(query: unknown) {
  const { page, limit, search, status } = volunteerPaginationQuerySchema.parse(query);
  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;
  if (search) {
    filter.$or = [
      { volunteerNumber: { $regex: search, $options: 'i' } },
      { 'personalInfo.fullName': { $regex: search, $options: 'i' } },
      { 'personalInfo.email': { $regex: search, $options: 'i' } },
    ];
  }
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    VolunteerModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    VolunteerModel.countDocuments(filter),
  ]);
  return {
    items: items.map(toVolunteerDto),
    meta: buildPaginationMeta(page, limit, total),
  };
}

export async function getVolunteerById(id: string) {
  const volunteer = await VolunteerModel.findById(id);
  if (!volunteer) throw new AppError(404, 'Volunteer not found.', 'VOLUNTEER_NOT_FOUND');
  return toVolunteerDto(volunteer);
}

export async function getMyVolunteerProfile(userId: string) {
  const volunteer = await VolunteerModel.findOne({ userId, status: { $in: ['active', 'inactive'] } });
  const applications = await VolunteerApplicationModel.find({ userId }).sort({ createdAt: -1 });

  let assignments: ReturnType<typeof toAssignmentDto>[] = [];
  let attendance: ReturnType<typeof toAttendanceDto>[] = [];

  if (volunteer) {
    const assignmentDocs = await VolunteerAssignmentModel.find({ volunteerId: volunteer._id })
      .sort({ assignedAt: -1 });
    const opportunityIds = assignmentDocs.map((a) => a.opportunityId);
    const opportunities = await VolunteerOpportunityModel.find({ _id: { $in: opportunityIds } });
    const oppMap = new Map(opportunities.map((o) => [o._id.toString(), o]));

    assignments = assignmentDocs.map((a) =>
      toAssignmentDto(a, oppMap.get(a.opportunityId.toString())),
    );

    const attendanceDocs = await VolunteerAttendanceModel.find({ volunteerId: volunteer._id })
      .sort({ date: -1 })
      .limit(50);
    attendance = attendanceDocs.map(toAttendanceDto);
  }

  return {
    volunteer: volunteer ? toVolunteerDto(volunteer) : null,
    applications: applications.map(toApplicationDto),
    assignments,
    attendance,
  };
}

export async function logHours(input: unknown, req: Request) {
  const data = logVolunteerHoursSchema.parse(input);
  const volunteer = await VolunteerModel.findById(data.volunteerId);
  if (!volunteer) throw new AppError(404, 'Volunteer not found.', 'VOLUNTEER_NOT_FOUND');

  volunteer.totalHoursLogged += data.hours;
  volunteer.statusHistory.push({
    status: 'hours_logged',
    note: data.note ?? `Logged ${data.hours} hours`,
    actorId: new Types.ObjectId(req.user!.id),
    createdAt: new Date(),
  });
  await volunteer.save();

  await createAuditLog(auditFromRequest(req, {
    action: 'volunteer.hours_log',
    entityType: 'Volunteer',
    entityId: volunteer._id.toString(),
    afterSummary: `${data.hours} hours`,
  }));

  return toVolunteerDto(volunteer);
}

// ─── Opportunities ──────────────────────────────────────────────────────────

export async function listPublicOpportunities() {
  const items = await VolunteerOpportunityModel.find({
    status: { $in: ['open', 'full'] },
    endDate: { $gte: new Date() },
  }).sort({ startDate: 1 });
  return items.map(toOpportunityDto);
}

export async function listOpportunities(query: unknown) {
  const { page, limit, search, status } = volunteerPaginationQuerySchema.parse(query);
  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;
  if (search) {
    filter.$or = [
      { 'title.en': { $regex: search, $options: 'i' } },
      { location: { $regex: search, $options: 'i' } },
    ];
  }
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    VolunteerOpportunityModel.find(filter).sort({ startDate: 1 }).skip(skip).limit(limit),
    VolunteerOpportunityModel.countDocuments(filter),
  ]);
  return {
    items: items.map(toOpportunityDto),
    meta: buildPaginationMeta(page, limit, total),
  };
}

export async function getOpportunityById(id: string) {
  const opportunity = await VolunteerOpportunityModel.findById(id);
  if (!opportunity) throw new AppError(404, 'Opportunity not found.', 'OPPORTUNITY_NOT_FOUND');
  return toOpportunityDto(opportunity);
}

export async function createOpportunity(input: unknown, req: Request) {
  const data = createVolunteerOpportunitySchema.parse(input);
  const opportunity = await VolunteerOpportunityModel.create({
    title: data.title,
    description: data.description,
    location: data.location,
    startDate: new Date(data.startDate),
    endDate: new Date(data.endDate),
    slots: data.slots,
    assignedCount: 0,
    skillsRequired: data.skillsRequired,
    status: data.status,
    createdBy: new Types.ObjectId(req.user!.id),
  });

  await createAuditLog(auditFromRequest(req, {
    action: 'volunteer_opportunity.create',
    entityType: 'VolunteerOpportunity',
    entityId: opportunity._id.toString(),
  }));

  return toOpportunityDto(opportunity);
}

export async function updateOpportunity(id: string, input: unknown, req: Request) {
  const data = updateVolunteerOpportunitySchema.parse(input);
  const opportunity = await VolunteerOpportunityModel.findById(id);
  if (!opportunity) throw new AppError(404, 'Opportunity not found.', 'OPPORTUNITY_NOT_FOUND');

  if (data.title) opportunity.title = { ...opportunity.title, ...data.title };
  if (data.description) opportunity.description = { ...opportunity.description, ...data.description };
  if (data.location) opportunity.location = data.location;
  if (data.startDate) opportunity.startDate = new Date(data.startDate);
  if (data.endDate) opportunity.endDate = new Date(data.endDate);
  if (data.slots !== undefined) opportunity.slots = data.slots;
  if (data.skillsRequired) opportunity.skillsRequired = data.skillsRequired;
  if (data.status) opportunity.status = data.status;

  await opportunity.save();

  await createAuditLog(auditFromRequest(req, {
    action: 'volunteer_opportunity.update',
    entityType: 'VolunteerOpportunity',
    entityId: opportunity._id.toString(),
  }));

  return toOpportunityDto(opportunity);
}

// ─── Assignments ────────────────────────────────────────────────────────────

export async function listAssignments(query: unknown) {
  const { page, limit, opportunityId, status } = volunteerPaginationQuerySchema.parse(query);
  const filter: Record<string, unknown> = {};
  if (opportunityId) filter.opportunityId = opportunityId;
  if (status) filter.status = status;
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    VolunteerAssignmentModel.find(filter).sort({ assignedAt: -1 }).skip(skip).limit(limit),
    VolunteerAssignmentModel.countDocuments(filter),
  ]);

  const volunteerIds = items.map((a) => a.volunteerId);
  const opportunityIds = items.map((a) => a.opportunityId);
  const [volunteers, opportunities] = await Promise.all([
    VolunteerModel.find({ _id: { $in: volunteerIds } }),
    VolunteerOpportunityModel.find({ _id: { $in: opportunityIds } }),
  ]);
  const volMap = new Map(volunteers.map((v) => [v._id.toString(), v]));
  const oppMap = new Map(opportunities.map((o) => [o._id.toString(), o]));

  return {
    items: items.map((a) =>
      toAssignmentDto(
        a,
        oppMap.get(a.opportunityId.toString()),
        volMap.get(a.volunteerId.toString()),
      ),
    ),
    meta: buildPaginationMeta(page, limit, total),
  };
}

export async function assignVolunteer(input: unknown, req: Request) {
  const data = assignVolunteerSchema.parse(input);
  const [opportunity, volunteer] = await Promise.all([
    VolunteerOpportunityModel.findById(data.opportunityId),
    VolunteerModel.findById(data.volunteerId),
  ]);
  if (!opportunity) throw new AppError(404, 'Opportunity not found.', 'OPPORTUNITY_NOT_FOUND');
  if (!volunteer) throw new AppError(404, 'Volunteer not found.', 'VOLUNTEER_NOT_FOUND');
  if (volunteer.status !== 'active') {
    throw new AppError(400, 'Only active volunteers can be assigned.', 'VOLUNTEER_INACTIVE');
  }
  if (!['open', 'full'].includes(opportunity.status)) {
    throw new AppError(400, 'Opportunity is not open for assignments.', 'OPPORTUNITY_CLOSED');
  }
  if (opportunity.assignedCount >= opportunity.slots) {
    throw new AppError(400, 'All slots are filled.', 'OPPORTUNITY_FULL');
  }

  const existing = await VolunteerAssignmentModel.findOne({
    opportunityId: opportunity._id,
    volunteerId: volunteer._id,
    status: { $ne: 'cancelled' },
  });
  if (existing) {
    throw new AppError(409, 'Volunteer is already assigned to this opportunity.', 'ALREADY_ASSIGNED');
  }

  const assignment = await VolunteerAssignmentModel.create({
    opportunityId: opportunity._id,
    volunteerId: volunteer._id,
    status: 'assigned',
    assignedBy: new Types.ObjectId(req.user!.id),
    assignedAt: new Date(),
    notes: data.notes,
  });

  opportunity.assignedCount += 1;
  await opportunity.save();
  await syncOpportunityStatus(opportunity._id);

  await createAuditLog(auditFromRequest(req, {
    action: 'volunteer.assign',
    entityType: 'VolunteerAssignment',
    entityId: assignment._id.toString(),
    afterSummary: `${volunteer.volunteerNumber} → ${opportunity.title.en}`,
  }));

  return toAssignmentDto(assignment, opportunity, volunteer);
}

// ─── Attendance ─────────────────────────────────────────────────────────────

export async function recordAttendance(input: unknown, req: Request) {
  const data = recordAttendanceSchema.parse(input);
  const assignment = await VolunteerAssignmentModel.findById(data.assignmentId);
  if (!assignment) throw new AppError(404, 'Assignment not found.', 'ASSIGNMENT_NOT_FOUND');

  const attendanceDate = new Date(data.date);
  let attendance = await VolunteerAttendanceModel.findOne({
    assignmentId: assignment._id,
    date: attendanceDate,
  });

  if (attendance) {
    const previousHours = attendance.hoursLogged;
    attendance.checkInTime = data.checkInTime ?? attendance.checkInTime;
    attendance.checkOutTime = data.checkOutTime ?? attendance.checkOutTime;
    attendance.hoursLogged = data.hoursLogged;
    attendance.status = data.status;
    attendance.notes = data.notes ?? attendance.notes;
    attendance.recordedBy = new Types.ObjectId(req.user!.id);
    await attendance.save();

    if (data.hoursLogged > previousHours && data.status !== 'absent') {
      const volunteer = await VolunteerModel.findById(assignment.volunteerId);
      if (volunteer) {
        volunteer.totalHoursLogged += data.hoursLogged - previousHours;
        await volunteer.save();
      }
    }
  } else {
    attendance = await VolunteerAttendanceModel.create({
      assignmentId: assignment._id,
      opportunityId: assignment.opportunityId,
      volunteerId: assignment.volunteerId,
      date: attendanceDate,
      checkInTime: data.checkInTime,
      checkOutTime: data.checkOutTime,
      hoursLogged: data.hoursLogged,
      status: data.status,
      recordedBy: new Types.ObjectId(req.user!.id),
      notes: data.notes,
    });
  }

  if (data.hoursLogged > 0 && data.status !== 'absent') {
    const volunteer = await VolunteerModel.findById(assignment.volunteerId);
    if (volunteer) {
      volunteer.totalHoursLogged += data.hoursLogged;
      await volunteer.save();
    }
  }

  await createAuditLog(auditFromRequest(req, {
    action: 'volunteer.attendance',
    entityType: 'VolunteerAttendance',
    entityId: attendance._id.toString(),
  }));

  return toAttendanceDto(attendance);
}
