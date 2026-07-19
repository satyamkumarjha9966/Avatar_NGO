import type { Request } from 'express';
import type { AuditLogEntry } from '@avataar/shared-types';
import { auditQuerySchema } from '@avataar/shared-validation';
import { AuditLogModel } from './audit.model.js';
import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { buildPaginationMeta } from '../../shared/mappers.js';

export interface AuditLogInput {
  actorId?: string;
  actorEmail?: string;
  action: string;
  entityType: string;
  entityId?: string;
  ipAddress?: string;
  userAgent?: string;
  requestId?: string;
  beforeSummary?: string;
  afterSummary?: string;
  reason?: string;
  metadata?: Record<string, unknown>;
}

export async function createAuditLog(input: AuditLogInput): Promise<void> {
  if (!env.ENABLE_AUDIT_LOGS) return;

  try {
    await AuditLogModel.create(input);
  } catch (error) {
    logger.error({ err: error, action: input.action }, 'Failed to create audit log');
  }
}

export function auditFromRequest(
  req: Request,
  data: Omit<AuditLogInput, 'ipAddress' | 'userAgent' | 'requestId' | 'actorId' | 'actorEmail'>,
): AuditLogInput {
  return {
    ...data,
    actorId: req.user?.id,
    actorEmail: req.user?.email,
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
    requestId: req.requestId,
  };
}

function toAuditLogDto(doc: InstanceType<typeof AuditLogModel>): AuditLogEntry {
  return {
    id: doc._id.toString(),
    actorId: doc.actorId?.toString(),
    actorEmail: doc.actorEmail,
    action: doc.action,
    entityType: doc.entityType,
    entityId: doc.entityId,
    ipAddress: doc.ipAddress,
    userAgent: doc.userAgent,
    requestId: doc.requestId,
    beforeSummary: doc.beforeSummary,
    afterSummary: doc.afterSummary,
    reason: doc.reason,
    createdAt: doc.createdAt.toISOString(),
  };
}

export async function listAuditLogs(query: unknown) {
  const { page, limit, action, entityType, actorEmail, dateFrom, dateTo } = auditQuerySchema.parse(query);
  const filter: Record<string, unknown> = {};

  if (action) filter.action = { $regex: action, $options: 'i' };
  if (entityType) filter.entityType = entityType;
  if (actorEmail) filter.actorEmail = { $regex: actorEmail, $options: 'i' };
  if (dateFrom || dateTo) {
    const range: Record<string, Date> = {};
    if (dateFrom) range.$gte = new Date(dateFrom);
    if (dateTo) range.$lte = new Date(dateTo);
    filter.createdAt = range;
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    AuditLogModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    AuditLogModel.countDocuments(filter),
  ]);

  return { items: items.map(toAuditLogDto), meta: buildPaginationMeta(page, limit, total) };
}
