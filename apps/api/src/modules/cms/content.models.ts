import { Schema, model, type Document } from 'mongoose';
import type { LocalizedString, LocalizedHtml } from '@avataar/shared-types';
import { localizedStringSchema, localizedHtmlSchema } from '../settings/organization-settings.model.js';

export interface ITeamMember extends Document {
  name: LocalizedString;
  role: LocalizedString;
  bio?: LocalizedHtml;
  photoUrl?: string;
  email?: string;
  memberType: 'management' | 'board' | 'team';
  sortOrder: number;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const teamMemberSchema = new Schema<ITeamMember>(
  {
    name: { type: localizedStringSchema, required: true },
    role: { type: localizedStringSchema, required: true },
    bio: localizedHtmlSchema,
    photoUrl: String,
    email: String,
    memberType: { type: String, enum: ['management', 'board', 'team'], default: 'team', index: true },
    sortOrder: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

export const TeamMemberModel = model<ITeamMember>('TeamMember', teamMemberSchema);

export interface IFaq extends Document {
  question: LocalizedString;
  answer: LocalizedHtml;
  category: string;
  sortOrder: number;
  isPublished: boolean;
}

const faqSchema = new Schema<IFaq>(
  {
    question: { type: localizedStringSchema, required: true },
    answer: { type: localizedHtmlSchema, required: true },
    category: { type: String, default: 'general', index: true },
    sortOrder: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

export const FaqModel = model<IFaq>('FAQ', faqSchema);

export interface ITestimonial extends Document {
  name: LocalizedString;
  role?: LocalizedString;
  content: LocalizedString;
  photoUrl?: string;
  rating?: number;
  isPublished: boolean;
  sortOrder: number;
}

const testimonialSchema = new Schema<ITestimonial>(
  {
    name: { type: localizedStringSchema, required: true },
    role: localizedStringSchema,
    content: { type: localizedStringSchema, required: true },
    photoUrl: String,
    rating: { type: Number, min: 1, max: 5 },
    isPublished: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const TestimonialModel = model<ITestimonial>('Testimonial', testimonialSchema);

export interface IGallery extends Document {
  title: LocalizedString;
  description?: LocalizedString;
  coverImage?: string;
  images: Array<{ url: string; caption?: LocalizedString; sortOrder: number }>;
  isPublished: boolean;
  createdAt: Date;
}

const gallerySchema = new Schema<IGallery>(
  {
    title: { type: localizedStringSchema, required: true },
    description: localizedStringSchema,
    coverImage: String,
    images: [{
      url: { type: String, required: true },
      caption: localizedStringSchema,
      sortOrder: { type: Number, default: 0 },
    }],
    isPublished: { type: Boolean, default: true, index: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const GalleryModel = model<IGallery>('Gallery', gallerySchema);

export interface ISuccessStory extends Document {
  slug: string;
  title: LocalizedString;
  content: LocalizedHtml;
  excerpt: LocalizedString;
  featuredImage?: string;
  program?: string;
  beneficiaryName?: string;
  seo?: { title?: LocalizedString; description?: LocalizedString; keywords?: string[]; canonicalUrl?: string };
  status: 'draft' | 'published' | 'archived';
  publishedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const successStorySchema = new Schema<ISuccessStory>(
  {
    slug: { type: String, required: true, unique: true, index: true },
    title: { type: localizedStringSchema, required: true },
    content: { type: localizedHtmlSchema, required: true },
    excerpt: { type: localizedStringSchema, required: true },
    featuredImage: String,
    program: String,
    beneficiaryName: String,
    seo: {
      title: localizedStringSchema,
      description: localizedStringSchema,
      keywords: [String],
      canonicalUrl: String,
    },
    status: { type: String, enum: ['draft', 'published', 'archived'], default: 'draft', index: true },
    publishedAt: Date,
  },
  { timestamps: true },
);

export const SuccessStoryModel = model<ISuccessStory>('SuccessStory', successStorySchema);

export interface IPublicEvent extends Document {
  slug: string;
  title: LocalizedString;
  excerpt: LocalizedString;
  description: LocalizedHtml;
  location?: string;
  startDate: Date;
  endDate?: Date;
  featuredImage?: string;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const publicEventSchema = new Schema<IPublicEvent>(
  {
    slug: { type: String, required: true, unique: true, index: true },
    title: { type: localizedStringSchema, required: true },
    excerpt: { type: localizedStringSchema, required: true },
    description: { type: localizedHtmlSchema, required: true },
    location: String,
    startDate: { type: Date, required: true, index: true },
    endDate: Date,
    featuredImage: String,
    isPublished: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

export const PublicEventModel = model<IPublicEvent>('PublicEvent', publicEventSchema);

export interface IPartner extends Document {
  name: LocalizedString;
  description?: LocalizedString;
  logoUrl?: string;
  websiteUrl?: string;
  partnerType: 'corporate' | 'ngo' | 'government' | 'individual';
  sortOrder: number;
  isPublished: boolean;
}

const partnerSchema = new Schema<IPartner>(
  {
    name: { type: localizedStringSchema, required: true },
    description: localizedStringSchema,
    logoUrl: String,
    websiteUrl: String,
    partnerType: { type: String, enum: ['corporate', 'ngo', 'government', 'individual'], default: 'corporate' },
    sortOrder: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

export const PartnerModel = model<IPartner>('Partner', partnerSchema);

export interface IVideo extends Document {
  title: LocalizedString;
  description?: LocalizedString;
  youtubeId: string;
  thumbnailUrl?: string;
  sortOrder: number;
  isPublished: boolean;
}

const videoSchema = new Schema<IVideo>(
  {
    title: { type: localizedStringSchema, required: true },
    description: localizedStringSchema,
    youtubeId: { type: String, required: true },
    thumbnailUrl: String,
    sortOrder: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

export const VideoModel = model<IVideo>('Video', videoSchema);
