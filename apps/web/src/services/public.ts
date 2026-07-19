import type { ApiResponse } from '@avataar/shared-types';
import type {
  OrganizationSettings,
  PublicHomeData,
  CmsPage,
  BlogPost,
  NewsPost,
  TeamMember,
  Faq,
  Testimonial,
  Gallery,
  SuccessStory,
  PublicEvent,
  Partner,
  Video,
} from '@avataar/shared-types';
import { apiClient } from './api';

export async function fetchPublicSettings(): Promise<OrganizationSettings> {
  const { data } = await apiClient.get<ApiResponse<OrganizationSettings>>('/public/settings');
  if (!data.success) throw data;
  return data.data;
}

export async function fetchHomeData(lang?: string): Promise<PublicHomeData> {
  const { data } = await apiClient.get<ApiResponse<PublicHomeData>>('/public/home', { params: { lang } });
  if (!data.success) throw data;
  return data.data;
}

export async function fetchPublicPage(slug: string): Promise<CmsPage> {
  const { data } = await apiClient.get<ApiResponse<CmsPage>>(`/public/pages/${slug}`);
  if (!data.success) throw data;
  return data.data;
}

export async function fetchBlogs(): Promise<BlogPost[]> {
  const { data } = await apiClient.get<ApiResponse<BlogPost[]>>('/public/blogs');
  if (!data.success) throw data;
  return data.data;
}

export async function fetchBlog(slug: string): Promise<BlogPost> {
  const { data } = await apiClient.get<ApiResponse<BlogPost>>(`/public/blogs/${slug}`);
  if (!data.success) throw data;
  return data.data;
}

export async function fetchNews(): Promise<NewsPost[]> {
  const { data } = await apiClient.get<ApiResponse<NewsPost[]>>('/public/news');
  if (!data.success) throw data;
  return data.data;
}

export async function fetchNewsPost(slug: string): Promise<NewsPost> {
  const { data } = await apiClient.get<ApiResponse<NewsPost>>(`/public/news/${slug}`);
  if (!data.success) throw data;
  return data.data;
}

export async function fetchTeam(type?: string): Promise<TeamMember[]> {
  const { data } = await apiClient.get<ApiResponse<TeamMember[]>>('/public/team', { params: { type } });
  if (!data.success) throw data;
  return data.data;
}

export async function fetchFaqs(): Promise<Faq[]> {
  const { data } = await apiClient.get<ApiResponse<Faq[]>>('/public/faqs');
  if (!data.success) throw data;
  return data.data;
}

export async function fetchTestimonials(): Promise<Testimonial[]> {
  const { data } = await apiClient.get<ApiResponse<Testimonial[]>>('/public/testimonials');
  if (!data.success) throw data;
  return data.data;
}

export async function fetchGalleries(): Promise<Gallery[]> {
  const { data } = await apiClient.get<ApiResponse<Gallery[]>>('/public/galleries');
  if (!data.success) throw data;
  return data.data;
}

export async function fetchSuccessStories(): Promise<SuccessStory[]> {
  const { data } = await apiClient.get<ApiResponse<SuccessStory[]>>('/public/success-stories');
  if (!data.success) throw data;
  return data.data;
}

export async function fetchSuccessStory(slug: string): Promise<SuccessStory> {
  const { data } = await apiClient.get<ApiResponse<SuccessStory>>(`/public/success-stories/${slug}`);
  if (!data.success) throw data;
  return data.data;
}

export async function fetchEvents(): Promise<PublicEvent[]> {
  const { data } = await apiClient.get<ApiResponse<PublicEvent[]>>('/public/events');
  if (!data.success) throw data;
  return data.data;
}

export async function fetchEvent(slug: string): Promise<PublicEvent> {
  const { data } = await apiClient.get<ApiResponse<PublicEvent>>(`/public/events/${slug}`);
  if (!data.success) throw data;
  return data.data;
}

export async function fetchPartners(): Promise<Partner[]> {
  const { data } = await apiClient.get<ApiResponse<Partner[]>>('/public/partners');
  if (!data.success) throw data;
  return data.data;
}

export async function fetchVideos(): Promise<Video[]> {
  const { data } = await apiClient.get<ApiResponse<Video[]>>('/public/videos');
  if (!data.success) throw data;
  return data.data;
}


export function getLocalized<T extends { en: string; hi?: string }>(value: T, lang: string): string {
  if (lang === 'hi' && value.hi) return value.hi;
  return value.en;
}
