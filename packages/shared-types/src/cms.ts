export interface LocalizedString {
  en: string;
  hi?: string;
}

export interface LocalizedHtml {
  en: string;
  hi?: string;
}

export interface SeoMeta {
  title?: LocalizedString;
  description?: LocalizedString;
  keywords?: string[];
  canonicalUrl?: string;
}

export interface OrganizationSettings {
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
  updatedAt?: string;
}

export interface CmsPage {
  id: string;
  pageType: string;
  slug: string;
  title: LocalizedString;
  content: LocalizedHtml;
  excerpt?: LocalizedString;
  featuredImage?: string;
  seo?: SeoMeta;
  status: 'draft' | 'published' | 'archived';
  publishedAt?: string;
  authorId?: string;
  lastEditorId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: LocalizedString;
  content: LocalizedHtml;
  excerpt: LocalizedString;
  featuredImage?: string;
  author?: string;
  tags?: string[];
  seo?: SeoMeta;
  status: 'draft' | 'published' | 'archived';
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NewsPost extends BlogPost {}

export interface TeamMember {
  id: string;
  name: LocalizedString;
  role: LocalizedString;
  bio?: LocalizedHtml;
  photoUrl?: string;
  email?: string;
  memberType: 'management' | 'board' | 'team';
  sortOrder: number;
  isPublished: boolean;
}

export interface Faq {
  id: string;
  question: LocalizedString;
  answer: LocalizedHtml;
  category: string;
  sortOrder: number;
  isPublished: boolean;
}

export interface Testimonial {
  id: string;
  name: LocalizedString;
  role?: LocalizedString;
  content: LocalizedString;
  photoUrl?: string;
  rating?: number;
  isPublished: boolean;
  sortOrder: number;
}

export interface GalleryImage {
  url: string;
  caption?: LocalizedString;
  sortOrder: number;
}

export interface Gallery {
  id: string;
  title: LocalizedString;
  description?: LocalizedString;
  coverImage?: string;
  images: GalleryImage[];
  isPublished: boolean;
  createdAt: string;
}

export interface SuccessStory {
  id: string;
  slug: string;
  title: LocalizedString;
  content: LocalizedHtml;
  excerpt: LocalizedString;
  featuredImage?: string;
  program?: string;
  beneficiaryName?: string;
  seo?: SeoMeta;
  status: 'draft' | 'published' | 'archived';
  publishedAt?: string;
  createdAt: string;
}

export interface PublicEvent {
  id: string;
  slug: string;
  title: LocalizedString;
  excerpt: LocalizedString;
  description: LocalizedHtml;
  location?: string;
  startDate: string;
  endDate?: string;
  featuredImage?: string;
}

export interface Partner {
  id: string;
  name: LocalizedString;
  description?: LocalizedString;
  logoUrl?: string;
  websiteUrl?: string;
  partnerType: 'corporate' | 'ngo' | 'government' | 'individual';
}

export interface Video {
  id: string;
  title: LocalizedString;
  description?: LocalizedString;
  youtubeId: string;
  thumbnailUrl?: string;
}

export interface PublicHomeData {
  settings: OrganizationSettings;
  missionStatement: string;
  featuredPrograms: Array<{ title: string; description: string; slug?: string }>;
  impactStats: Array<{ label: string; value: string }>;
  activeCampaigns: Array<{ id: string; title: string; slug: string; raised: number; target: number; progressPercent: number }>;
  upcomingEvents: Array<{ id: string; slug: string; title: string; date: string; location?: string }>;
  successStories: SuccessStory[];
  testimonials: Testimonial[];
  latestNews: NewsPost[];
  galleryPreview: GalleryImage[];
  partners: Partner[];
}

export type CmsStatus = 'draft' | 'published' | 'archived';
