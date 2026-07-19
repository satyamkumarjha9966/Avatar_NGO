import { Schema, model, type Document } from 'mongoose';
import type { LocalizedString, LocalizedHtml } from '@avataar/shared-types';

const localizedStringSchema = new Schema(
  { en: { type: String, required: true }, hi: { type: String } },
  { _id: false },
);

const localizedHtmlSchema = new Schema(
  { en: { type: String, required: true }, hi: { type: String } },
  { _id: false },
);

export interface IOrganizationSettings extends Document {
  name: LocalizedString;
  tagline: LocalizedString;
  logoUrl?: string;
  faviconUrl?: string;
  primaryColor: string;
  secondaryColor: string;
  email: string;
  phone?: string;
  address: LocalizedString;
  city?: string;
  state?: string;
  postalCode?: string;
  country: string;
  pan?: string;
  registrationNumber?: string;
  eightyGNumber?: string;
  socialLinks: {
    facebook?: string;
    twitter?: string;
    instagram?: string;
    linkedin?: string;
    youtube?: string;
  };
  footerText?: LocalizedString;
  updatedAt: Date;
  createdAt: Date;
}

const organizationSettingsSchema = new Schema<IOrganizationSettings>(
  {
    name: { type: localizedStringSchema, required: true },
    tagline: { type: localizedStringSchema, required: true },
    logoUrl: String,
    faviconUrl: String,
    primaryColor: { type: String, default: '#1565C0' },
    secondaryColor: { type: String, default: '#FF6F00' },
    email: { type: String, required: true },
    phone: String,
    address: { type: localizedStringSchema, required: true },
    city: String,
    state: String,
    postalCode: String,
    country: { type: String, default: 'IN' },
    pan: String,
    registrationNumber: String,
    eightyGNumber: String,
    socialLinks: {
      facebook: String,
      twitter: String,
      instagram: String,
      linkedin: String,
      youtube: String,
    },
    footerText: localizedStringSchema,
  },
  { timestamps: true },
);

export const OrganizationSettingsModel = model<IOrganizationSettings>(
  'OrganizationSettings',
  organizationSettingsSchema,
);

export { localizedStringSchema, localizedHtmlSchema };
