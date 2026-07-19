import { APP_NAME, APP_TAGLINE } from '@avataar/shared-config';
import { OrganizationSettingsModel } from './organization-settings.model.js';
import { sanitizeLocalizedHtml } from '../../utils/sanitize.js';
import type { LocalizedHtml } from '@avataar/shared-types';
import { createAuditLog, auditFromRequest } from '../audit/audit.service.js';
import type { Request } from 'express';

const DEFAULT_SETTINGS = {
  name: { en: APP_NAME, hi: 'अवतार' },
  tagline: { en: APP_TAGLINE, hi: 'जीवन बदलना, भविष्य बनाना' },
  primaryColor: '#1565C0',
  secondaryColor: '#FF6F00',
  email: 'contact@example.org',
  address: {
    en: '123 NGO Street, Community Center, New Delhi',
    hi: '123 एनजीओ स्ट्रीट, सामुदायिक केंद्र, नई दिल्ली',
  },
  city: 'New Delhi',
  state: 'Delhi',
  postalCode: '110001',
  country: 'IN',
  socialLinks: {},
  footerText: {
    en: 'Transforming Lives, Building Futures',
    hi: 'जीवन बदलना, भविष्य बनाना',
  },
};

export async function getOrganizationSettings() {
  let settings = await OrganizationSettingsModel.findOne();
  if (!settings) {
    settings = await OrganizationSettingsModel.create(DEFAULT_SETTINGS);
  }
  return settings;
}

export async function updateOrganizationSettings(
  input: Record<string, unknown>,
  req: Request,
) {
  const settings = await getOrganizationSettings();
  const before = settings.toObject();

  Object.assign(settings, input);
  await settings.save();

  await createAuditLog(auditFromRequest(req, {
    action: 'settings.updated',
    entityType: 'OrganizationSettings',
    entityId: settings._id.toString(),
    beforeSummary: JSON.stringify({ name: before.name }),
    afterSummary: JSON.stringify({ name: settings.name }),
  }));

  return settings;
}

export function sanitizeContentFields<T extends { content?: LocalizedHtml }>(data: T): T {
  if (data.content) {
    return { ...data, content: sanitizeLocalizedHtml(data.content) };
  }
  return data;
}
