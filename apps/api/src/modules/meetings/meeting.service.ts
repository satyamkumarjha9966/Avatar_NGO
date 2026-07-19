import type { Request } from 'express';
import { Types } from 'mongoose';
import {
  meetingsPaginationSchema,
  createMeetingSchema,
  updateMeetingSchema,
  createMeetingAgendaSchema,
  updateMeetingAgendaSchema,
  createMeetingMinuteSchema,
  updateMeetingMinuteSchema,
  createMeetingDecisionSchema,
  updateMeetingDecisionSchema,
  createMeetingActionItemSchema,
  updateMeetingActionItemSchema,
  createGovernanceDocumentSchema,
  updateGovernanceDocumentSchema,
} from '@avataar/shared-validation';
import type {
  Meeting,
  MeetingAgenda,
  MeetingMinute,
  MeetingDecision,
  MeetingActionItem,
  GovernanceDocument,
  MeetingDetail,
} from '@avataar/shared-types';
import { AppError } from '../../middleware/error-handler.js';
import { buildPaginationMeta } from '../../shared/mappers.js';
import { auditFromRequest, createAuditLog } from '../audit/audit.service.js';
import { MeetingModel } from './meeting.model.js';
import { MeetingAgendaModel } from './meeting-agenda.model.js';
import { MeetingMinuteModel } from './meeting-minute.model.js';
import { MeetingDecisionModel } from './meeting-decision.model.js';
import { MeetingActionItemModel } from './meeting-action-item.model.js';
import { GovernanceDocumentModel } from './governance-document.model.js';

function canManageRestricted(req: Request): boolean {
  return req.user?.permissions.includes('meetings.manage_documents') ?? false;
}

function restrictedFilter(req: Request): Record<string, unknown> {
  if (canManageRestricted(req)) return {};
  return { isRestricted: false };
}

function toMeetingDto(doc: InstanceType<typeof MeetingModel>): Meeting {
  return {
    id: doc._id.toString(),
    title: doc.title,
    date: doc.date.toISOString(),
    location: doc.location,
    status: doc.status,
    attendees: doc.attendees.map((a) => ({
      name: a.name,
      email: a.email,
      role: a.role,
    })),
    isRestricted: doc.isRestricted,
    description: doc.description,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function toAgendaDto(doc: InstanceType<typeof MeetingAgendaModel>): MeetingAgenda {
  return {
    id: doc._id.toString(),
    meetingId: doc.meetingId.toString(),
    title: doc.title,
    description: doc.description,
    sortOrder: doc.sortOrder,
    durationMinutes: doc.durationMinutes,
    presenter: doc.presenter,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function toMinuteDto(doc: InstanceType<typeof MeetingMinuteModel>): MeetingMinute {
  return {
    id: doc._id.toString(),
    meetingId: doc.meetingId.toString(),
    content: doc.content,
    recordedBy: doc.recordedBy,
    recordedAt: doc.recordedAt.toISOString(),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function toDecisionDto(doc: InstanceType<typeof MeetingDecisionModel>): MeetingDecision {
  return {
    id: doc._id.toString(),
    meetingId: doc.meetingId.toString(),
    title: doc.title,
    description: doc.description,
    decidedAt: doc.decidedAt.toISOString(),
    status: doc.status,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function toActionItemDto(doc: InstanceType<typeof MeetingActionItemModel>): MeetingActionItem {
  return {
    id: doc._id.toString(),
    meetingId: doc.meetingId.toString(),
    title: doc.title,
    description: doc.description,
    assignedTo: doc.assignedTo,
    dueDate: doc.dueDate?.toISOString(),
    status: doc.status,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function toGovernanceDocumentDto(doc: InstanceType<typeof GovernanceDocumentModel>): GovernanceDocument {
  return {
    id: doc._id.toString(),
    title: doc.title,
    documentType: doc.documentType,
    description: doc.description,
    fileUrl: doc.fileUrl,
    fileName: doc.fileName,
    isRestricted: doc.isRestricted,
    meetingId: doc.meetingId?.toString(),
    uploadedBy: doc.uploadedBy?.toString(),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

async function ensureMeetingAccess(id: string, req: Request) {
  const meeting = await MeetingModel.findById(id);
  if (!meeting) throw new AppError(404, 'Meeting not found.', 'NOT_FOUND');
  if (meeting.isRestricted && !canManageRestricted(req)) {
    throw new AppError(403, 'Access to restricted meeting denied.', 'FORBIDDEN');
  }
  return meeting;
}

// --- Meetings ---

export async function listMeetings(query: unknown, req: Request) {
  const { page, limit, search, status } = meetingsPaginationSchema.parse(query);
  const filter: Record<string, unknown> = { ...restrictedFilter(req) };
  if (status) filter.status = status;
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { location: { $regex: search, $options: 'i' } },
    ];
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    MeetingModel.find(filter).sort({ date: -1 }).skip(skip).limit(limit),
    MeetingModel.countDocuments(filter),
  ]);
  return { items: items.map(toMeetingDto), meta: buildPaginationMeta(page, limit, total) };
}

export async function getMeetingById(id: string, req: Request): Promise<MeetingDetail> {
  const meeting = await ensureMeetingAccess(id, req);
  const meetingId = meeting._id;

  const [agenda, minutes, decisions, actionItems] = await Promise.all([
    MeetingAgendaModel.find({ meetingId }).sort({ sortOrder: 1 }),
    MeetingMinuteModel.find({ meetingId }).sort({ recordedAt: -1 }),
    MeetingDecisionModel.find({ meetingId }).sort({ decidedAt: -1 }),
    MeetingActionItemModel.find({ meetingId }).sort({ createdAt: -1 }),
  ]);

  return {
    ...toMeetingDto(meeting),
    agenda: agenda.map(toAgendaDto),
    minutes: minutes.map(toMinuteDto),
    decisions: decisions.map(toDecisionDto),
    actionItems: actionItems.map(toActionItemDto),
  };
}

export async function createMeeting(input: unknown, req: Request) {
  const data = createMeetingSchema.parse(input);
  if (data.isRestricted && !canManageRestricted(req)) {
    throw new AppError(403, 'Cannot create restricted meeting.', 'FORBIDDEN');
  }

  const meeting = await MeetingModel.create(data);
  await createAuditLog(auditFromRequest(req, {
    action: 'meeting.create',
    entityType: 'Meeting',
    entityId: meeting._id.toString(),
    afterSummary: meeting.title,
  }));
  return toMeetingDto(meeting);
}

export async function updateMeeting(id: string, input: unknown, req: Request) {
  const data = updateMeetingSchema.parse(input);
  const meeting = await ensureMeetingAccess(id, req);

  if (data.isRestricted && !canManageRestricted(req)) {
    throw new AppError(403, 'Cannot mark meeting as restricted.', 'FORBIDDEN');
  }

  Object.assign(meeting, data);
  await meeting.save();
  await createAuditLog(auditFromRequest(req, {
    action: 'meeting.update',
    entityType: 'Meeting',
    entityId: meeting._id.toString(),
    afterSummary: meeting.title,
  }));
  return toMeetingDto(meeting);
}

// --- Agenda ---

export async function listAgendaItems(meetingId: string, req: Request) {
  await ensureMeetingAccess(meetingId, req);
  const items = await MeetingAgendaModel.find({ meetingId: new Types.ObjectId(meetingId) }).sort({ sortOrder: 1 });
  return items.map(toAgendaDto);
}

export async function createAgendaItem(meetingId: string, input: unknown, req: Request) {
  await ensureMeetingAccess(meetingId, req);
  const data = createMeetingAgendaSchema.parse(input);
  const item = await MeetingAgendaModel.create({ ...data, meetingId: new Types.ObjectId(meetingId) });
  await createAuditLog(auditFromRequest(req, {
    action: 'meeting.agenda.create',
    entityType: 'MeetingAgenda',
    entityId: item._id.toString(),
    metadata: { meetingId },
  }));
  return toAgendaDto(item);
}

export async function updateAgendaItem(agendaId: string, input: unknown, req: Request) {
  const data = updateMeetingAgendaSchema.parse(input);
  const item = await MeetingAgendaModel.findById(agendaId);
  if (!item) throw new AppError(404, 'Agenda item not found.', 'NOT_FOUND');
  await ensureMeetingAccess(item.meetingId.toString(), req);

  Object.assign(item, data);
  await item.save();
  await createAuditLog(auditFromRequest(req, {
    action: 'meeting.agenda.update',
    entityType: 'MeetingAgenda',
    entityId: item._id.toString(),
  }));
  return toAgendaDto(item);
}

// --- Minutes ---

export async function listMinutes(meetingId: string, req: Request) {
  await ensureMeetingAccess(meetingId, req);
  const items = await MeetingMinuteModel.find({ meetingId: new Types.ObjectId(meetingId) }).sort({ recordedAt: -1 });
  return items.map(toMinuteDto);
}

export async function createMinute(meetingId: string, input: unknown, req: Request) {
  await ensureMeetingAccess(meetingId, req);
  const data = createMeetingMinuteSchema.parse(input);
  const item = await MeetingMinuteModel.create({
    ...data,
    meetingId: new Types.ObjectId(meetingId),
    recordedAt: data.recordedAt ?? new Date(),
  });
  await createAuditLog(auditFromRequest(req, {
    action: 'meeting.minute.create',
    entityType: 'MeetingMinute',
    entityId: item._id.toString(),
    metadata: { meetingId },
  }));
  return toMinuteDto(item);
}

export async function updateMinute(minuteId: string, input: unknown, req: Request) {
  const data = updateMeetingMinuteSchema.parse(input);
  const item = await MeetingMinuteModel.findById(minuteId);
  if (!item) throw new AppError(404, 'Meeting minutes not found.', 'NOT_FOUND');
  await ensureMeetingAccess(item.meetingId.toString(), req);

  Object.assign(item, data);
  await item.save();
  await createAuditLog(auditFromRequest(req, {
    action: 'meeting.minute.update',
    entityType: 'MeetingMinute',
    entityId: item._id.toString(),
  }));
  return toMinuteDto(item);
}

// --- Decisions ---

export async function listDecisions(meetingId: string, req: Request) {
  await ensureMeetingAccess(meetingId, req);
  const items = await MeetingDecisionModel.find({ meetingId: new Types.ObjectId(meetingId) }).sort({ decidedAt: -1 });
  return items.map(toDecisionDto);
}

export async function createDecision(meetingId: string, input: unknown, req: Request) {
  await ensureMeetingAccess(meetingId, req);
  const data = createMeetingDecisionSchema.parse(input);
  const item = await MeetingDecisionModel.create({
    ...data,
    meetingId: new Types.ObjectId(meetingId),
    decidedAt: data.decidedAt ?? new Date(),
  });
  await createAuditLog(auditFromRequest(req, {
    action: 'meeting.decision.create',
    entityType: 'MeetingDecision',
    entityId: item._id.toString(),
    afterSummary: item.title,
    metadata: { meetingId },
  }));
  return toDecisionDto(item);
}

export async function updateDecision(decisionId: string, input: unknown, req: Request) {
  const data = updateMeetingDecisionSchema.parse(input);
  const item = await MeetingDecisionModel.findById(decisionId);
  if (!item) throw new AppError(404, 'Decision not found.', 'NOT_FOUND');
  await ensureMeetingAccess(item.meetingId.toString(), req);

  Object.assign(item, data);
  await item.save();
  await createAuditLog(auditFromRequest(req, {
    action: 'meeting.decision.update',
    entityType: 'MeetingDecision',
    entityId: item._id.toString(),
  }));
  return toDecisionDto(item);
}

// --- Action Items ---

export async function listActionItems(meetingId: string, req: Request) {
  await ensureMeetingAccess(meetingId, req);
  const items = await MeetingActionItemModel.find({ meetingId: new Types.ObjectId(meetingId) }).sort({ createdAt: -1 });
  return items.map(toActionItemDto);
}

export async function createActionItem(meetingId: string, input: unknown, req: Request) {
  await ensureMeetingAccess(meetingId, req);
  const data = createMeetingActionItemSchema.parse(input);
  const item = await MeetingActionItemModel.create({ ...data, meetingId: new Types.ObjectId(meetingId) });
  await createAuditLog(auditFromRequest(req, {
    action: 'meeting.action_item.create',
    entityType: 'MeetingActionItem',
    entityId: item._id.toString(),
    afterSummary: item.title,
    metadata: { meetingId },
  }));
  return toActionItemDto(item);
}

export async function updateActionItem(itemId: string, input: unknown, req: Request) {
  const data = updateMeetingActionItemSchema.parse(input);
  const item = await MeetingActionItemModel.findById(itemId);
  if (!item) throw new AppError(404, 'Action item not found.', 'NOT_FOUND');
  await ensureMeetingAccess(item.meetingId.toString(), req);

  Object.assign(item, data);
  await item.save();
  await createAuditLog(auditFromRequest(req, {
    action: 'meeting.action_item.update',
    entityType: 'MeetingActionItem',
    entityId: item._id.toString(),
  }));
  return toActionItemDto(item);
}

// --- Governance Documents ---

export async function listGovernanceDocuments(query: unknown, req: Request) {
  const { page, limit, search } = meetingsPaginationSchema.parse(query);
  const filter: Record<string, unknown> = { ...restrictedFilter(req) };
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { documentType: { $regex: search, $options: 'i' } },
    ];
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    GovernanceDocumentModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    GovernanceDocumentModel.countDocuments(filter),
  ]);
  return { items: items.map(toGovernanceDocumentDto), meta: buildPaginationMeta(page, limit, total) };
}

export async function createGovernanceDocument(input: unknown, req: Request) {
  const data = createGovernanceDocumentSchema.parse(input);
  if (data.isRestricted && !canManageRestricted(req)) {
    throw new AppError(403, 'Cannot create restricted document.', 'FORBIDDEN');
  }

  const doc = await GovernanceDocumentModel.create({
    ...data,
    meetingId: data.meetingId ? new Types.ObjectId(data.meetingId) : undefined,
    uploadedBy: req.user?.id ? new Types.ObjectId(req.user.id) : undefined,
  });
  await createAuditLog(auditFromRequest(req, {
    action: 'governance_document.create',
    entityType: 'GovernanceDocument',
    entityId: doc._id.toString(),
    afterSummary: doc.title,
  }));
  return toGovernanceDocumentDto(doc);
}

export async function updateGovernanceDocument(id: string, input: unknown, req: Request) {
  const data = updateGovernanceDocumentSchema.parse(input);
  const filter = { _id: id, ...restrictedFilter(req) };
  const doc = await GovernanceDocumentModel.findOne(filter);
  if (!doc) throw new AppError(404, 'Governance document not found.', 'NOT_FOUND');

  if (data.isRestricted && !canManageRestricted(req)) {
    throw new AppError(403, 'Cannot mark document as restricted.', 'FORBIDDEN');
  }

  Object.assign(doc, {
    ...data,
    meetingId: data.meetingId ? new Types.ObjectId(data.meetingId) : doc.meetingId,
  });
  await doc.save();
  await createAuditLog(auditFromRequest(req, {
    action: 'governance_document.update',
    entityType: 'GovernanceDocument',
    entityId: doc._id.toString(),
    afterSummary: doc.title,
  }));
  return toGovernanceDocumentDto(doc);
}
