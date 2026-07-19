import type { Request, Response } from 'express';
import {
  createCmsPageSchema,
  updateCmsPageSchema,
  createBlogPostSchema,
  createNewsPostSchema,
  createTeamMemberSchema,
  createFaqSchema,
  createTestimonialSchema,
  createGallerySchema,
  createSuccessStorySchema,
} from '@avataar/shared-validation';
import { CmsPageModel } from './cms-page.model.js';
import { BlogPostModel, NewsPostModel } from './blog-post.model.js';
import {
  TeamMemberModel,
  FaqModel,
  TestimonialModel,
  GalleryModel,
  SuccessStoryModel,
} from './content.models.js';
import {
  listContent,
  createContent,
  updateContent,
  publishContent,
  deleteContent,
} from './cms.service.js';
import { sendSuccess } from '../../shared/response.js';
import { toDto } from '../../shared/mappers.js';

export class CmsController {
  // CMS Pages
  async listPages(req: Request, res: Response) {
    const result = await listContent(CmsPageModel, req.query);
    sendSuccess(res, result.items, 'Pages retrieved.', 200, result.meta);
  }

  async createPage(req: Request, res: Response) {
    const input = createCmsPageSchema.parse(req.body);
    const page = await createContent(CmsPageModel, input, req, 'CmsPage');
    sendSuccess(res, page, 'Page created.', 201);
  }

  async updatePage(req: Request, res: Response) {
    const input = updateCmsPageSchema.parse(req.body);
    const page = await updateContent(CmsPageModel, String(req.params.id), input, req, 'CmsPage');
    sendSuccess(res, page, 'Page updated.');
  }

  async publishPage(req: Request, res: Response) {
    const page = await publishContent(CmsPageModel, String(req.params.id), req, 'CmsPage');
    sendSuccess(res, page, 'Page published.');
  }

  async deletePage(req: Request, res: Response) {
    await deleteContent(CmsPageModel, String(req.params.id), req, 'CmsPage');
    sendSuccess(res, null, 'Page deleted.');
  }

  // Blog
  async listBlogs(req: Request, res: Response) {
    const result = await listContent(BlogPostModel, req.query);
    sendSuccess(res, result.items, 'Blog posts retrieved.', 200, result.meta);
  }

  async createBlog(req: Request, res: Response) {
    const input = createBlogPostSchema.parse(req.body);
    const post = await createContent(BlogPostModel, input, req, 'BlogPost');
    sendSuccess(res, post, 'Blog post created.', 201);
  }

  async updateBlog(req: Request, res: Response) {
    const input = createBlogPostSchema.partial().parse(req.body);
    const post = await updateContent(BlogPostModel, String(req.params.id), input, req, 'BlogPost');
    sendSuccess(res, post, 'Blog post updated.');
  }

  async publishBlog(req: Request, res: Response) {
    const post = await publishContent(BlogPostModel, String(req.params.id), req, 'BlogPost');
    sendSuccess(res, post, 'Blog post published.');
  }

  // News
  async listNews(req: Request, res: Response) {
    const result = await listContent(NewsPostModel, req.query);
    sendSuccess(res, result.items, 'News posts retrieved.', 200, result.meta);
  }

  async createNews(req: Request, res: Response) {
    const input = createNewsPostSchema.parse(req.body);
    const post = await createContent(NewsPostModel, input, req, 'NewsPost');
    sendSuccess(res, post, 'News post created.', 201);
  }

  async publishNews(req: Request, res: Response) {
    const post = await publishContent(NewsPostModel, String(req.params.id), req, 'NewsPost');
    sendSuccess(res, post, 'News post published.');
  }

  // Team
  async listTeam(req: Request, res: Response) {
    const members = await TeamMemberModel.find().sort({ sortOrder: 1 });
    sendSuccess(res, members.map(toDto));
  }

  async createTeamMember(req: Request, res: Response) {
    const input = createTeamMemberSchema.parse(req.body);
    const member = await TeamMemberModel.create(input);
    sendSuccess(res, toDto(member), 'Team member created.', 201);
  }

  // FAQ
  async listFaqs(req: Request, res: Response) {
    const faqs = await FaqModel.find().sort({ sortOrder: 1 });
    sendSuccess(res, faqs.map(toDto));
  }

  async createFaq(req: Request, res: Response) {
    const input = createFaqSchema.parse(req.body);
    const faq = await FaqModel.create(input);
    sendSuccess(res, toDto(faq), 'FAQ created.', 201);
  }

  // Testimonials
  async listTestimonials(req: Request, res: Response) {
    const items = await TestimonialModel.find().sort({ sortOrder: 1 });
    sendSuccess(res, items.map(toDto));
  }

  async createTestimonial(req: Request, res: Response) {
    const input = createTestimonialSchema.parse(req.body);
    const item = await TestimonialModel.create(input);
    sendSuccess(res, toDto(item), 'Testimonial created.', 201);
  }

  // Gallery
  async listGalleries(req: Request, res: Response) {
    const galleries = await GalleryModel.find().sort({ createdAt: -1 });
    sendSuccess(res, galleries.map(toDto));
  }

  async createGallery(req: Request, res: Response) {
    const input = createGallerySchema.parse(req.body);
    const gallery = await GalleryModel.create(input);
    sendSuccess(res, toDto(gallery), 'Gallery created.', 201);
  }

  // Success Stories
  async listStories(req: Request, res: Response) {
    const result = await listContent(SuccessStoryModel, req.query);
    sendSuccess(res, result.items, 'Success stories retrieved.', 200, result.meta);
  }

  async createStory(req: Request, res: Response) {
    const input = createSuccessStorySchema.parse(req.body);
    const story = await createContent(SuccessStoryModel, input, req, 'SuccessStory');
    sendSuccess(res, story, 'Success story created.', 201);
  }

  async publishStory(req: Request, res: Response) {
    const story = await publishContent(SuccessStoryModel, String(req.params.id), req, 'SuccessStory');
    sendSuccess(res, story, 'Success story published.');
  }
}

export const cmsController = new CmsController();
