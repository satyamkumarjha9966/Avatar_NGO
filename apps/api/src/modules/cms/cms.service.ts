import type { Model, Document, FilterQuery } from 'mongoose';
import { cmsPaginationQuerySchema } from '@avataar/shared-validation';
import { sanitizeContentFields } from '../settings/settings.service.js';
import { createAuditLog, auditFromRequest } from '../audit/audit.service.js';
import type { Request } from 'express';
import { AppError } from '../../middleware/error-handler.js';
import { toDto, buildPaginationMeta } from '../../shared/mappers.js';

interface PublishableDoc extends Document {
  status: string;
  publishedAt?: Date;
  slug?: string;
}

export async function listContent<T extends Document>(
  model: Model<T>,
  query: Record<string, unknown>,
  extraFilter: FilterQuery<T> = {},
) {
  const { page, limit, search, status, sortOrder } = cmsPaginationQuerySchema.parse(query);
  const filter: FilterQuery<T> = { ...extraFilter };
  if (status) (filter as Record<string, unknown>).status = status;
  if (search) {
    (filter as Record<string, unknown>)['title.en'] = { $regex: search, $options: 'i' };
  }

  const [items, total] = await Promise.all([
    model.find(filter).sort({ createdAt: sortOrder === 'asc' ? 1 : -1 }).skip((page - 1) * limit).limit(limit),
    model.countDocuments(filter),
  ]);

  return { items: items.map(toDto), meta: buildPaginationMeta(page, limit, total) };
}

export async function getBySlug<T extends Document>(model: Model<T>, slug: string) {
  const item = await model.findOne({ slug } as FilterQuery<T>);
  if (!item) throw new AppError(404, 'Content not found.', 'NOT_FOUND');
  return toDto(item);
}

export async function getById<T extends Document>(model: Model<T>, id: string) {
  const item = await model.findById(id);
  if (!item) throw new AppError(404, 'Content not found.', 'NOT_FOUND');
  return toDto(item);
}

export async function createContent<T extends Document>(
  model: Model<T>,
  data: Record<string, unknown>,
  req: Request,
  entityType: string,
) {
  const sanitized = sanitizeContentFields(data as { content?: { en: string; hi?: string } });
  const doc = await model.create({
    ...sanitized,
    authorId: req.user?.id,
    lastEditorId: req.user?.id,
  });

  await createAuditLog(auditFromRequest(req, {
    action: 'cms.created',
    entityType,
    entityId: doc._id.toString(),
  }));

  return toDto(doc);
}

export async function updateContent<T extends Document>(
  model: Model<T>,
  id: string,
  data: Record<string, unknown>,
  req: Request,
  entityType: string,
) {
  const sanitized = sanitizeContentFields(data as { content?: { en: string; hi?: string } });
  const doc = await model.findByIdAndUpdate(
    id,
    { ...sanitized, lastEditorId: req.user?.id },
    { new: true, runValidators: true },
  );
  if (!doc) throw new AppError(404, 'Content not found.', 'NOT_FOUND');

  await createAuditLog(auditFromRequest(req, {
    action: 'cms.updated',
    entityType,
    entityId: id,
  }));

  return toDto(doc);
}

export async function publishContent<T extends PublishableDoc>(
  model: Model<T>,
  id: string,
  req: Request,
  entityType: string,
) {
  const doc = await model.findById(id);
  if (!doc) throw new AppError(404, 'Content not found.', 'NOT_FOUND');

  doc.status = 'published';
  doc.publishedAt = new Date();
  await doc.save();

  await createAuditLog(auditFromRequest(req, {
    action: 'cms.published',
    entityType,
    entityId: id,
  }));

  return toDto(doc);
}

export async function deleteContent<T extends Document>(
  model: Model<T>,
  id: string,
  req: Request,
  entityType: string,
) {
  const doc = await model.findByIdAndDelete(id);
  if (!doc) throw new AppError(404, 'Content not found.', 'NOT_FOUND');

  await createAuditLog(auditFromRequest(req, {
    action: 'cms.deleted',
    entityType,
    entityId: id,
  }));
}
