import { Types } from 'mongoose';
import {
  notificationPaginationQuerySchema,
  markNotificationsReadSchema,
  updateNotificationPreferencesSchema,
} from '@avataar/shared-validation';
import type {
  Notification,
  NotificationCategory,
  NotificationPreference,
} from '@avataar/shared-types';
import { AppError } from '../../middleware/error-handler.js';
import { buildPaginationMeta, toDto } from '../../shared/mappers.js';
import { NotificationModel } from './notification.model.js';
import { NotificationPreferenceModel } from './notification-preference.model.js';
import { NotificationTemplateModel } from './notification-template.model.js';
import { enqueueEmail, enqueueWhatsApp } from './notification.queue.js';
import { emitNotificationToUser } from '../../socket/socket.server.js';
import type { IDonation } from '../donations/donation.model.js';
import { logger } from '../../config/logger.js';

function toNotificationDto(doc: InstanceType<typeof NotificationModel>): Notification {
  const dto = toDto(doc) as Record<string, unknown>;
  return {
    id: dto.id as string,
    userId: doc.userId.toString(),
    title: doc.title,
    body: doc.body,
    category: doc.category,
    type: doc.type,
    status: doc.status,
    readAt: doc.readAt?.toISOString(),
    metadata: doc.metadata,
    entityType: doc.entityType,
    entityId: doc.entityId,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function toPreferenceDto(doc: InstanceType<typeof NotificationPreferenceModel>): NotificationPreference {
  const categoryPreferences: Partial<Record<NotificationCategory, boolean>> = {};
  if (doc.categoryPreferences instanceof Map) {
    for (const [key, value] of doc.categoryPreferences.entries()) {
      categoryPreferences[key as NotificationCategory] = value;
    }
  } else if (doc.categoryPreferences) {
    Object.assign(categoryPreferences, doc.categoryPreferences);
  }

  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    emailEnabled: doc.emailEnabled,
    whatsappEnabled: doc.whatsappEnabled,
    inAppEnabled: doc.inAppEnabled,
    categoryPreferences,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function renderTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => vars[key] ?? '');
}

export async function getOrCreatePreferences(userId: string): Promise<NotificationPreference> {
  let pref = await NotificationPreferenceModel.findOne({ userId: new Types.ObjectId(userId) });
  if (!pref) {
    pref = await NotificationPreferenceModel.create({ userId: new Types.ObjectId(userId) });
  }
  return toPreferenceDto(pref);
}

export interface CreateNotificationInput {
  userId: string;
  title: string;
  body: string;
  category: NotificationCategory;
  type: string;
  metadata?: Record<string, unknown>;
  entityType?: string;
  entityId?: string;
  email?: { to: string; subject: string; body: string };
  whatsapp?: { to: string; message: string };
}

export async function createNotification(input: CreateNotificationInput): Promise<Notification | null> {
  const preferences = await getOrCreatePreferences(input.userId);
  const categoryEnabled = preferences.categoryPreferences[input.category] ?? true;

  if (!categoryEnabled) {
    return null;
  }

  let notification: Notification | null = null;

  if (preferences.inAppEnabled) {
    const doc = await NotificationModel.create({
      userId: new Types.ObjectId(input.userId),
      title: input.title,
      body: input.body,
      category: input.category,
      type: input.type,
      status: 'sent',
      metadata: input.metadata,
      entityType: input.entityType,
      entityId: input.entityId,
    });
    notification = toNotificationDto(doc);
    emitNotificationToUser(input.userId, notification);
  }

  if (preferences.emailEnabled && input.email) {
    void enqueueEmail({
      to: input.email.to,
      subject: input.email.subject,
      body: input.email.body,
      metadata: input.metadata,
    }).catch((err) => logger.error({ err }, 'Failed to enqueue email notification'));
  }

  if (preferences.whatsappEnabled && input.whatsapp) {
    void enqueueWhatsApp({
      to: input.whatsapp.to,
      message: input.whatsapp.message,
      metadata: input.metadata,
    }).catch((err) => logger.error({ err }, 'Failed to enqueue WhatsApp notification'));
  }

  return notification;
}

export async function listNotifications(userId: string, query: unknown) {
  const parsed = notificationPaginationQuerySchema.parse(query);
  const filter: Record<string, unknown> = { userId: new Types.ObjectId(userId) };

  if (parsed.category) filter.category = parsed.category;
  if (parsed.unreadOnly) filter.status = { $ne: 'read' };

  const skip = (parsed.page - 1) * parsed.limit;
  const sortField = parsed.sortBy ?? 'createdAt';
  const sortOrder = parsed.sortOrder === 'asc' ? 1 : -1;

  const [items, total] = await Promise.all([
    NotificationModel.find(filter)
      .sort({ [sortField]: sortOrder })
      .skip(skip)
      .limit(parsed.limit),
    NotificationModel.countDocuments(filter),
  ]);

  return {
    items: items.map(toNotificationDto),
    meta: buildPaginationMeta(parsed.page, parsed.limit, total),
  };
}

export async function getUnreadCount(userId: string): Promise<number> {
  return NotificationModel.countDocuments({
    userId: new Types.ObjectId(userId),
    status: { $ne: 'read' },
  });
}

export async function markNotificationRead(userId: string, notificationId: string): Promise<Notification> {
  const doc = await NotificationModel.findOneAndUpdate(
    { _id: notificationId, userId: new Types.ObjectId(userId) },
    { status: 'read', readAt: new Date() },
    { new: true },
  );
  if (!doc) {
    throw new AppError(404, 'Notification not found.', 'NOTIFICATION_NOT_FOUND');
  }
  return toNotificationDto(doc);
}

export async function markNotificationsRead(userId: string, input: unknown): Promise<{ updated: number }> {
  const parsed = markNotificationsReadSchema.parse(input);

  const filter: Record<string, unknown> = {
    userId: new Types.ObjectId(userId),
    status: { $ne: 'read' },
  };

  if (!parsed.all && parsed.ids) {
    filter._id = { $in: parsed.ids.map((id) => new Types.ObjectId(id)) };
  }

  const result = await NotificationModel.updateMany(filter, {
    status: 'read',
    readAt: new Date(),
  });

  return { updated: result.modifiedCount };
}

export async function updatePreferences(userId: string, input: unknown): Promise<NotificationPreference> {
  const parsed = updateNotificationPreferencesSchema.parse(input);
  const update: Record<string, unknown> = {};

  if (parsed.emailEnabled !== undefined) update.emailEnabled = parsed.emailEnabled;
  if (parsed.whatsappEnabled !== undefined) update.whatsappEnabled = parsed.whatsappEnabled;
  if (parsed.inAppEnabled !== undefined) update.inAppEnabled = parsed.inAppEnabled;
  if (parsed.categoryPreferences) {
    for (const [key, value] of Object.entries(parsed.categoryPreferences)) {
      update[`categoryPreferences.${key}`] = value;
    }
  }

  const pref = await NotificationPreferenceModel.findOneAndUpdate(
    { userId: new Types.ObjectId(userId) },
    { $set: update },
    { upsert: true, new: true },
  );

  return toPreferenceDto(pref!);
}

function formatAmount(paise: number): string {
  return `₹${(paise / 100).toLocaleString('en-IN')}`;
}

export async function notifyDonationSuccess(donation: IDonation): Promise<void> {
  const amount = formatAmount(donation.amountPaise);
  const donorName = donation.donorDetails.name;
  const receiptNumber = donation.receiptNumber ?? donation.donationNumber;

  const template = await NotificationTemplateModel.findOne({
    key: 'donation.success',
    isActive: true,
  });

  const vars: Record<string, string> = {
    donorName,
    amount,
    receiptNumber,
    purpose: donation.purpose,
  };

  const title = template
    ? renderTemplate(template.subject, vars)
    : 'Thank you for your donation!';
  const body = template
    ? renderTemplate(template.bodyTemplate, vars)
    : `Dear ${donorName}, we received your donation of ${amount}. Receipt: ${receiptNumber}.`;

  const emailBody = `<p>${body.replace(/\n/g, '<br/>')}</p>`;
  const whatsappMessage = template?.whatsappTemplate
    ? renderTemplate(template.whatsappTemplate, vars)
    : body;

  if (donation.userId) {
    await createNotification({
      userId: donation.userId.toString(),
      title,
      body,
      category: 'donation',
      type: 'donation.success',
      metadata: {
        donationId: donation._id.toString(),
        receiptNumber,
        amountPaise: donation.amountPaise,
      },
      entityType: 'Donation',
      entityId: donation._id.toString(),
      email: donation.consentCommunication
        ? { to: donation.donorDetails.email, subject: title, body: emailBody }
        : undefined,
      whatsapp: donation.consentCommunication
        ? { to: donation.donorDetails.mobile, message: whatsappMessage }
        : undefined,
    });
    return;
  }

  if (donation.consentCommunication) {
    void enqueueEmail({
      to: donation.donorDetails.email,
      subject: title,
      body: emailBody,
    }).catch((err) => logger.error({ err }, 'Failed to send guest donation email'));

    void enqueueWhatsApp({
      to: donation.donorDetails.mobile,
      message: whatsappMessage,
    }).catch((err) => logger.error({ err }, 'Failed to send guest donation WhatsApp'));
  }
}

export async function seedNotificationTemplates(): Promise<void> {
  await NotificationTemplateModel.findOneAndUpdate(
    { key: 'donation.success' },
    {
      key: 'donation.success',
      name: 'Donation Success',
      category: 'donation',
      channels: ['in_app', 'email', 'whatsapp'],
      subject: 'Thank you for your donation, {{donorName}}!',
      bodyTemplate: 'Dear {{donorName}}, we received your donation of {{amount}} for {{purpose}}. Receipt number: {{receiptNumber}}.',
      whatsappTemplate: 'Thank you {{donorName}}! Donation of {{amount}} received. Receipt: {{receiptNumber}}.',
      isActive: true,
    },
    { upsert: true },
  );
}
