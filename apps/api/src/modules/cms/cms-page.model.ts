import { Schema, model, type Document, type Types } from 'mongoose';
import type { LocalizedString, LocalizedHtml, SeoMeta } from '@avataar/shared-types';
import { localizedStringSchema, localizedHtmlSchema } from '../settings/organization-settings.model.js';

export interface ICmsPage extends Document {
  pageType: string;
  slug: string;
  title: LocalizedString;
  content: LocalizedHtml;
  excerpt?: LocalizedString;
  featuredImage?: string;
  seo?: SeoMeta;
  status: 'draft' | 'published' | 'archived';
  publishedAt?: Date;
  authorId?: Types.ObjectId;
  lastEditorId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const seoSchema = new Schema(
  {
    title: localizedStringSchema,
    description: localizedStringSchema,
    keywords: [String],
    canonicalUrl: String,
  },
  { _id: false },
);

const cmsPageSchema = new Schema<ICmsPage>(
  {
    pageType: { type: String, required: true, index: true },
    slug: { type: String, required: true, unique: true, index: true },
    title: { type: localizedStringSchema, required: true },
    content: { type: localizedHtmlSchema, required: true },
    excerpt: localizedStringSchema,
    featuredImage: String,
    seo: seoSchema,
    status: { type: String, enum: ['draft', 'published', 'archived'], default: 'draft', index: true },
    publishedAt: Date,
    authorId: { type: Schema.Types.ObjectId, ref: 'User' },
    lastEditorId: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

cmsPageSchema.index({ status: 1, pageType: 1 });
cmsPageSchema.index({ createdAt: -1 });

export const CmsPageModel = model<ICmsPage>('CmsPage', cmsPageSchema);
