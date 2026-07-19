import { Schema, model, type Document, type Types } from 'mongoose';
import type { LocalizedString, LocalizedHtml, SeoMeta } from '@avataar/shared-types';
import { localizedStringSchema, localizedHtmlSchema } from '../settings/organization-settings.model.js';

interface IPostBase extends Document {
  slug: string;
  title: LocalizedString;
  content: LocalizedHtml;
  excerpt: LocalizedString;
  featuredImage?: string;
  author?: string;
  tags: string[];
  seo?: SeoMeta;
  status: 'draft' | 'published' | 'archived';
  publishedAt?: Date;
  authorId?: Types.ObjectId;
  lastEditorId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export type IBlogPost = IPostBase;
export type INewsPost = IPostBase;

const seoSchema = new Schema(
  {
    title: localizedStringSchema,
    description: localizedStringSchema,
    keywords: [String],
    canonicalUrl: String,
  },
  { _id: false },
);

function createPostSchema() {
  return new Schema<IPostBase>(
    {
      slug: { type: String, required: true, unique: true, index: true },
      title: { type: localizedStringSchema, required: true },
      content: { type: localizedHtmlSchema, required: true },
      excerpt: { type: localizedStringSchema, required: true },
      featuredImage: String,
      author: String,
      tags: [String],
      seo: seoSchema,
      status: { type: String, enum: ['draft', 'published', 'archived'], default: 'draft', index: true },
      publishedAt: Date,
      authorId: { type: Schema.Types.ObjectId, ref: 'User' },
      lastEditorId: { type: Schema.Types.ObjectId, ref: 'User' },
    },
    { timestamps: true },
  );
}

const blogPostSchema = createPostSchema();
blogPostSchema.index({ status: 1, publishedAt: -1 });

const newsPostSchema = createPostSchema();
newsPostSchema.index({ status: 1, publishedAt: -1 });

export const BlogPostModel = model<IBlogPost>('BlogPost', blogPostSchema);
export const NewsPostModel = model<INewsPost>('NewsPost', newsPostSchema);
