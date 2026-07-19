import type { Request } from 'express';
import { Types } from 'mongoose';
import { randomBytes } from 'node:crypto';
import {
  createProgramSchema,
  updateProgramSchema,
  programPaginationSchema,
  createProjectSchema,
  updateProjectSchema,
  createActivitySchema,
  updateActivitySchema,
  createBeneficiarySchema,
  updateBeneficiarySchema,
  beneficiaryPaginationSchema,
  createAssistanceRecordSchema,
  assistancePaginationSchema,
} from '@avataar/shared-validation';
import { AppError } from '../../middleware/error-handler.js';
import { encrypt, decrypt } from '../../utils/encryption.js';
import { buildPaginationMeta } from '../../shared/mappers.js';
import { ProgramModel } from './program.model.js';
import { ProjectModel } from './project.model.js';
import { ActivityModel } from './activity.model.js';
import { BeneficiaryModel } from './beneficiary.model.js';
import { AssistanceRecordModel } from './assistance-record.model.js';
import type {
  Program,
  Project,
  Activity,
  Beneficiary,
  AssistanceRecord,
  PublicProgramDetail,
} from '@avataar/shared-types';

function maskSensitive(value: string): string {
  if (value.length <= 4) return '****';
  return `${'*'.repeat(value.length - 4)}${value.slice(-4)}`;
}

function dateToIso(value?: Date | string): string | undefined {
  if (!value) return undefined;
  if (value instanceof Date) return value.toISOString();
  return value;
}

function toMilestoneDto(m: { title: string; description?: string; targetDate?: Date | string; completedAt?: Date | string }) {
  return {
    title: m.title,
    description: m.description,
    targetDate: dateToIso(m.targetDate),
    completedAt: dateToIso(m.completedAt),
  };
}

function canViewSensitive(req: Request): boolean {
  return req.user?.permissions.includes('beneficiaries.view_sensitive') ?? false;
}

function toProgramDto(doc: InstanceType<typeof ProgramModel>): Program {
  return {
    id: doc._id.toString(),
    name: doc.name,
    slug: doc.slug,
    summary: doc.summary,
    description: doc.description,
    coverImageUrl: doc.coverImageUrl,
    category: doc.category,
    status: doc.status,
    isFeatured: doc.isFeatured,
    startDate: doc.startDate?.toISOString(),
    endDate: doc.endDate?.toISOString(),
    beneficiaryCount: doc.beneficiaryCount,
    milestones: doc.milestones.map(toMilestoneDto),
    impactMetrics: doc.impactMetrics,
    managerId: doc.managerId?.toString(),
    seoTitle: doc.seoTitle,
    seoDescription: doc.seoDescription,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function toProjectDto(doc: InstanceType<typeof ProjectModel>): Project {
  return {
    id: doc._id.toString(),
    programId: doc.programId.toString(),
    name: doc.name,
    description: doc.description,
    status: doc.status,
    startDate: doc.startDate?.toISOString(),
    endDate: doc.endDate?.toISOString(),
    budgetPaise: doc.budgetPaise,
    milestones: doc.milestones.map(toMilestoneDto),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function toActivityDto(doc: InstanceType<typeof ActivityModel>): Activity {
  return {
    id: doc._id.toString(),
    programId: doc.programId.toString(),
    projectId: doc.projectId?.toString(),
    title: doc.title,
    description: doc.description,
    status: doc.status,
    scheduledAt: doc.scheduledAt?.toISOString(),
    completedAt: doc.completedAt?.toISOString(),
    location: doc.location,
    participantCount: doc.participantCount,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function toBeneficiaryDto(
  doc: InstanceType<typeof BeneficiaryModel>,
  includeSensitive = false,
): Beneficiary {
  let aadhaarMasked: string | undefined;
  let bankAccountMasked: string | undefined;

  if (includeSensitive && doc.aadhaarEncrypted) {
    try {
      aadhaarMasked = maskSensitive(decrypt(doc.aadhaarEncrypted));
    } catch {
      aadhaarMasked = '****';
    }
  } else if (doc.aadhaarEncrypted) {
    aadhaarMasked = '****';
  }

  if (includeSensitive && doc.bankAccountEncrypted) {
    try {
      bankAccountMasked = maskSensitive(decrypt(doc.bankAccountEncrypted));
    } catch {
      bankAccountMasked = '****';
    }
  } else if (doc.bankAccountEncrypted) {
    bankAccountMasked = '****';
  }

  return {
    id: doc._id.toString(),
    beneficiaryNumber: doc.beneficiaryNumber,
    fullName: doc.fullName,
    dateOfBirth: doc.dateOfBirth?.toISOString().split('T')[0],
    gender: doc.gender,
    mobile: doc.mobile,
    email: doc.email,
    address: doc.address,
    city: doc.city,
    state: doc.state,
    postalCode: doc.postalCode,
    programId: doc.programId?.toString(),
    aadhaarMasked,
    bankAccountMasked,
    bankIfsc: doc.bankIfsc,
    bankName: doc.bankName,
    status: doc.status,
    enrolledAt: doc.enrolledAt?.toISOString(),
    notes: doc.notes,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function toAssistanceDto(doc: InstanceType<typeof AssistanceRecordModel>): AssistanceRecord {
  return {
    id: doc._id.toString(),
    beneficiaryId: doc.beneficiaryId.toString(),
    programId: doc.programId?.toString(),
    projectId: doc.projectId?.toString(),
    type: doc.type,
    description: doc.description,
    amountPaise: doc.amountPaise,
    quantity: doc.quantity,
    unit: doc.unit,
    providedAt: doc.providedAt.toISOString(),
    providedBy: doc.providedBy?.toString(),
    notes: doc.notes,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function generateBeneficiaryNumber(): string {
  return `BEN-${randomBytes(4).toString('hex').toUpperCase()}`;
}

function parseMilestones(milestones: Array<{ targetDate?: string; completedAt?: string; title: string; description?: string }>) {
  return milestones.map((m) => ({
    title: m.title,
    description: m.description,
    targetDate: m.targetDate ? new Date(m.targetDate) : undefined,
    completedAt: m.completedAt ? new Date(m.completedAt) : undefined,
  }));
}

// --- Programs ---

export async function createProgram(input: unknown, req: Request) {
  const data = createProgramSchema.parse(input);
  const existing = await ProgramModel.findOne({ slug: data.slug });
  if (existing) throw new AppError(409, 'Program slug exists.', 'SLUG_EXISTS');

  const program = await ProgramModel.create({
    ...data,
    startDate: data.startDate ? new Date(data.startDate) : undefined,
    endDate: data.endDate ? new Date(data.endDate) : undefined,
    milestones: parseMilestones(data.milestones),
    managerId: req.user?.id ? new Types.ObjectId(req.user.id) : undefined,
  });
  return toProgramDto(program);
}

export async function updateProgram(id: string, input: unknown) {
  const data = updateProgramSchema.parse(input);
  const program = await ProgramModel.findById(id);
  if (!program) throw new AppError(404, 'Program not found.', 'NOT_FOUND');

  if (data.slug && data.slug !== program.slug) {
    const existing = await ProgramModel.findOne({ slug: data.slug });
    if (existing) throw new AppError(409, 'Program slug exists.', 'SLUG_EXISTS');
  }

  if (data.startDate) program.startDate = new Date(data.startDate);
  if (data.endDate) program.endDate = new Date(data.endDate);
  if (data.milestones) program.milestones = parseMilestones(data.milestones);

  const { startDate: _s, endDate: _e, milestones: _m, ...rest } = data;
  Object.assign(program, rest);
  await program.save();
  return toProgramDto(program);
}

export async function listPrograms(query: unknown, publicOnly = false) {
  const { page, limit, search, status, featured } = programPaginationSchema.parse(query);
  const filter: Record<string, unknown> = publicOnly ? { status: 'published' } : {};
  if (status) filter.status = status;
  if (featured) filter.isFeatured = true;
  if (search) {
    filter.$or = [
      { 'name.en': { $regex: search, $options: 'i' } },
      { slug: { $regex: search, $options: 'i' } },
    ];
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    ProgramModel.find(filter).sort({ isFeatured: -1, createdAt: -1 }).skip(skip).limit(limit),
    ProgramModel.countDocuments(filter),
  ]);
  return { items: items.map(toProgramDto), meta: buildPaginationMeta(page, limit, total) };
}

export async function getProgramById(id: string, publicOnly = false) {
  const filter: Record<string, unknown> = { _id: id };
  if (publicOnly) filter.status = 'published';
  const program = await ProgramModel.findOne(filter);
  if (!program) throw new AppError(404, 'Program not found.', 'NOT_FOUND');
  return toProgramDto(program);
}

export async function getProgramBySlug(slug: string, publicOnly = false): Promise<PublicProgramDetail> {
  const filter: Record<string, unknown> = { slug };
  if (publicOnly) filter.status = 'published';

  const program = await ProgramModel.findOne(filter);
  if (!program) throw new AppError(404, 'Program not found.', 'NOT_FOUND');

  const [projects, activities] = await Promise.all([
    ProjectModel.find({ programId: program._id }).sort({ createdAt: -1 }),
    ActivityModel.find({ programId: program._id }).sort({ scheduledAt: -1 }).limit(20),
  ]);

  return {
    ...toProgramDto(program),
    projects: projects.map(toProjectDto),
    activities: activities.map(toActivityDto),
  };
}

export async function publishProgram(id: string) {
  const program = await ProgramModel.findById(id);
  if (!program) throw new AppError(404, 'Program not found.', 'NOT_FOUND');
  program.status = 'published';
  await program.save();
  return toProgramDto(program);
}

// --- Projects ---

export async function createProject(input: unknown) {
  const data = createProjectSchema.parse(input);
  const program = await ProgramModel.findById(data.programId);
  if (!program) throw new AppError(404, 'Program not found.', 'NOT_FOUND');

  const project = await ProjectModel.create({
    ...data,
    programId: new Types.ObjectId(data.programId),
    startDate: data.startDate ? new Date(data.startDate) : undefined,
    endDate: data.endDate ? new Date(data.endDate) : undefined,
    milestones: parseMilestones(data.milestones),
  });
  return toProjectDto(project);
}

export async function updateProject(id: string, input: unknown) {
  const data = updateProjectSchema.parse(input);
  const project = await ProjectModel.findById(id);
  if (!project) throw new AppError(404, 'Project not found.', 'NOT_FOUND');

  if (data.startDate) project.startDate = new Date(data.startDate);
  if (data.endDate) project.endDate = new Date(data.endDate);
  if (data.milestones) project.milestones = parseMilestones(data.milestones);

  const { startDate: _s, endDate: _e, milestones: _m, ...rest } = data;
  Object.assign(project, rest);
  await project.save();
  return toProjectDto(project);
}

export async function listProjects(programId: string) {
  const program = await ProgramModel.findById(programId);
  if (!program) throw new AppError(404, 'Program not found.', 'NOT_FOUND');
  const projects = await ProjectModel.find({ programId: program._id }).sort({ createdAt: -1 });
  return projects.map(toProjectDto);
}

// --- Activities ---

export async function createActivity(input: unknown) {
  const data = createActivitySchema.parse(input);
  const program = await ProgramModel.findById(data.programId);
  if (!program) throw new AppError(404, 'Program not found.', 'NOT_FOUND');

  if (data.projectId) {
    const project = await ProjectModel.findById(data.projectId);
    if (!project) throw new AppError(404, 'Project not found.', 'NOT_FOUND');
  }

  const activity = await ActivityModel.create({
    ...data,
    programId: new Types.ObjectId(data.programId),
    projectId: data.projectId ? new Types.ObjectId(data.projectId) : undefined,
    scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : undefined,
    completedAt: data.completedAt ? new Date(data.completedAt) : undefined,
  });
  return toActivityDto(activity);
}

export async function updateActivity(id: string, input: unknown) {
  const data = updateActivitySchema.parse(input);
  const activity = await ActivityModel.findById(id);
  if (!activity) throw new AppError(404, 'Activity not found.', 'NOT_FOUND');

  if (data.projectId) {
    const project = await ProjectModel.findById(data.projectId);
    if (!project) throw new AppError(404, 'Project not found.', 'NOT_FOUND');
    activity.projectId = new Types.ObjectId(data.projectId);
  }

  if (data.scheduledAt) activity.scheduledAt = new Date(data.scheduledAt);
  if (data.completedAt) activity.completedAt = new Date(data.completedAt);

  const { scheduledAt: _s, completedAt: _c, projectId: _p, ...rest } = data;
  Object.assign(activity, rest);
  await activity.save();
  return toActivityDto(activity);
}

export async function listActivities(programId: string) {
  const program = await ProgramModel.findById(programId);
  if (!program) throw new AppError(404, 'Program not found.', 'NOT_FOUND');
  const activities = await ActivityModel.find({ programId: program._id }).sort({ scheduledAt: -1 });
  return activities.map(toActivityDto);
}

// --- Beneficiaries ---

export async function createBeneficiary(input: unknown) {
  const data = createBeneficiarySchema.parse(input);

  if (data.programId) {
    const program = await ProgramModel.findById(data.programId);
    if (!program) throw new AppError(404, 'Program not found.', 'NOT_FOUND');
  }

  const { aadhaar, bankAccount, ...rest } = data;
  const beneficiary = await BeneficiaryModel.create({
    ...rest,
    beneficiaryNumber: generateBeneficiaryNumber(),
    programId: data.programId ? new Types.ObjectId(data.programId) : undefined,
    aadhaarEncrypted: aadhaar ? encrypt(aadhaar) : undefined,
    bankAccountEncrypted: bankAccount ? encrypt(bankAccount) : undefined,
    enrolledAt: data.enrolledAt ? new Date(data.enrolledAt) : new Date(),
    dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : undefined,
  });

  if (data.programId) {
    await ProgramModel.findByIdAndUpdate(data.programId, { $inc: { beneficiaryCount: 1 } });
  }

  const withSensitive = await BeneficiaryModel.findById(beneficiary._id).select('+aadhaarEncrypted +bankAccountEncrypted');
  return toBeneficiaryDto(withSensitive!, false);
}

export async function updateBeneficiary(id: string, input: unknown, req: Request) {
  const data = updateBeneficiarySchema.parse(input);
  const beneficiary = await BeneficiaryModel.findById(id).select('+aadhaarEncrypted +bankAccountEncrypted');
  if (!beneficiary) throw new AppError(404, 'Beneficiary not found.', 'NOT_FOUND');

  const previousProgramId = beneficiary.programId?.toString();

  if (data.programId) {
    const program = await ProgramModel.findById(data.programId);
    if (!program) throw new AppError(404, 'Program not found.', 'NOT_FOUND');
    beneficiary.programId = new Types.ObjectId(data.programId);
  }

  if (data.aadhaar) beneficiary.aadhaarEncrypted = encrypt(data.aadhaar);
  if (data.bankAccount) beneficiary.bankAccountEncrypted = encrypt(data.bankAccount);
  if (data.dateOfBirth) beneficiary.dateOfBirth = new Date(data.dateOfBirth);
  if (data.enrolledAt) beneficiary.enrolledAt = new Date(data.enrolledAt);

  const { aadhaar: _a, bankAccount: _b, dateOfBirth: _d, enrolledAt: _e, programId: _p, ...rest } = data;
  Object.assign(beneficiary, rest);
  await beneficiary.save();

  if (data.programId && data.programId !== previousProgramId) {
    if (previousProgramId) {
      await ProgramModel.findByIdAndUpdate(previousProgramId, { $inc: { beneficiaryCount: -1 } });
    }
    await ProgramModel.findByIdAndUpdate(data.programId, { $inc: { beneficiaryCount: 1 } });
  }

  return toBeneficiaryDto(beneficiary, canViewSensitive(req));
}

export async function listBeneficiaries(query: unknown, req: Request) {
  const { page, limit, search, status, programId } = beneficiaryPaginationSchema.parse(query);
  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;
  if (programId) filter.programId = new Types.ObjectId(programId);
  if (search) {
    filter.$or = [
      { fullName: { $regex: search, $options: 'i' } },
      { beneficiaryNumber: { $regex: search, $options: 'i' } },
    ];
  }

  const skip = (page - 1) * limit;
  const sensitive = canViewSensitive(req);
  const selectFields = sensitive ? '+aadhaarEncrypted +bankAccountEncrypted' : '+aadhaarEncrypted +bankAccountEncrypted';

  const [items, total] = await Promise.all([
    BeneficiaryModel.find(filter).select(selectFields).sort({ createdAt: -1 }).skip(skip).limit(limit),
    BeneficiaryModel.countDocuments(filter),
  ]);
  return {
    items: items.map((b) => toBeneficiaryDto(b, sensitive)),
    meta: buildPaginationMeta(page, limit, total),
  };
}

export async function getBeneficiaryById(id: string, req: Request) {
  const beneficiary = await BeneficiaryModel.findById(id).select('+aadhaarEncrypted +bankAccountEncrypted');
  if (!beneficiary) throw new AppError(404, 'Beneficiary not found.', 'NOT_FOUND');
  return toBeneficiaryDto(beneficiary, canViewSensitive(req));
}

// --- Assistance Records ---

export async function createAssistanceRecord(input: unknown, req: Request) {
  const data = createAssistanceRecordSchema.parse(input);
  const beneficiary = await BeneficiaryModel.findById(data.beneficiaryId);
  if (!beneficiary) throw new AppError(404, 'Beneficiary not found.', 'NOT_FOUND');

  if (data.programId) {
    const program = await ProgramModel.findById(data.programId);
    if (!program) throw new AppError(404, 'Program not found.', 'NOT_FOUND');
  }

  const record = await AssistanceRecordModel.create({
    ...data,
    beneficiaryId: new Types.ObjectId(data.beneficiaryId),
    programId: data.programId ? new Types.ObjectId(data.programId) : undefined,
    projectId: data.projectId ? new Types.ObjectId(data.projectId) : undefined,
    providedAt: new Date(data.providedAt),
    providedBy: req.user?.id ? new Types.ObjectId(req.user.id) : undefined,
  });
  return toAssistanceDto(record);
}

export async function listAssistanceRecords(query: unknown) {
  const { page, limit, beneficiaryId, programId } = assistancePaginationSchema.parse(query);
  const filter: Record<string, unknown> = {};
  if (beneficiaryId) filter.beneficiaryId = new Types.ObjectId(beneficiaryId);
  if (programId) filter.programId = new Types.ObjectId(programId);

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    AssistanceRecordModel.find(filter).sort({ providedAt: -1 }).skip(skip).limit(limit),
    AssistanceRecordModel.countDocuments(filter),
  ]);
  return { items: items.map(toAssistanceDto), meta: buildPaginationMeta(page, limit, total) };
}

export { toProgramDto, toBeneficiaryDto };
