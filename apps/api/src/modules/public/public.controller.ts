import type { Request, Response } from 'express';
import { getOrganizationSettings } from '../settings/settings.service.js';
import { CmsPageModel } from '../cms/cms-page.model.js';
import { BlogPostModel, NewsPostModel } from '../cms/blog-post.model.js';
import {
  TeamMemberModel,
  FaqModel,
  TestimonialModel,
  GalleryModel,
  SuccessStoryModel,
  PublicEventModel,
  PartnerModel,
  VideoModel,
} from '../cms/content.models.js';
import { CrowdfundingCampaignModel } from '../campaigns/campaign.model.js';
import { ProgramModel } from '../programs/program.model.js';
import { sendSuccess } from '../../shared/response.js';
import { toDto } from '../../shared/mappers.js';
import { getLocalizedValue } from '../../utils/sanitize.js';
import { AppError } from '../../middleware/error-handler.js';
import { listMembershipPlans } from '../membership/membership-plan.service.js';
import { verifyMemberPublic, verifyCertificatePublic } from '../membership/member.service.js';
import { verifyDonationPublic } from '../donations/donation.service.js';
import { listPublicOpportunities } from '../volunteers/volunteer.service.js';
import { getRouteParam } from '../../utils/route-params.js';

function getLang(req: Request): string {
  return (req.query.lang as string) || 'en';
}

export class PublicController {
  async getSettings(_req: Request, res: Response) {
    const settings = await getOrganizationSettings();
    sendSuccess(res, toDto(settings));
  }

  async getHome(req: Request, res: Response) {
    const lang = getLang(req);
    const settings = await getOrganizationSettings();

    const [successStories, testimonials, latestNews, galleries, campaigns, programs, events, partners] = await Promise.all([
      SuccessStoryModel.find({ status: 'published' }).sort({ publishedAt: -1 }).limit(3),
      TestimonialModel.find({ isPublished: true }).sort({ sortOrder: 1 }).limit(6),
      NewsPostModel.find({ status: 'published' }).sort({ publishedAt: -1 }).limit(4),
      GalleryModel.find({ isPublished: true }).sort({ createdAt: -1 }).limit(1),
      CrowdfundingCampaignModel.find({ status: { $in: ['published', 'target_achieved'] }, isFeatured: true }).sort({ createdAt: -1 }).limit(3),
      ProgramModel.find({ status: 'published', isFeatured: true }).sort({ createdAt: -1 }).limit(3),
      PublicEventModel.find({ isPublished: true, startDate: { $gte: new Date() } }).sort({ startDate: 1 }).limit(4),
      PartnerModel.find({ isPublished: true }).sort({ sortOrder: 1 }).limit(8),
    ]);

    const galleryPreview = galleries[0]?.images.slice(0, 6) ?? [];

    const featuredPrograms = programs.length > 0
      ? programs.map((p) => ({
          title: getLocalizedValue(p.name, lang),
          description: getLocalizedValue(p.summary, lang),
          slug: p.slug,
        }))
      : [
          { title: getLocalizedValue({ en: 'Education for All', hi: 'सभी के लिए शिक्षा' }, lang), description: getLocalizedValue({ en: 'Quality education for underprivileged children.', hi: 'वंचित बच्चों के लिए गुणवत्तापूर्ण शिक्षा।' }, lang), slug: 'education-for-all' },
          { title: getLocalizedValue({ en: 'Healthcare Outreach', hi: 'स्वास्थ्य सेवा पहुंच' }, lang), description: getLocalizedValue({ en: 'Mobile health camps in rural communities.', hi: 'ग्रामीण समुदायों में मोबाइल स्वास्थ्य शिविर।' }, lang), slug: 'healthcare-outreach' },
          { title: getLocalizedValue({ en: 'Women Empowerment', hi: 'महिला सशक्तिकरण' }, lang), description: getLocalizedValue({ en: 'Skill development and livelihood programs.', hi: 'कौशल विकास और आजीविका कार्यक्रम।' }, lang), slug: 'women-empowerment' },
        ];

    sendSuccess(res, {
      settings: toDto(settings),
      missionStatement: getLocalizedValue(
        { en: 'To empower communities through sustainable development, education, and healthcare.', hi: 'सतत विकास, शिक्षा और स्वास्थ्य के माध्यम से समुदायों को सशक्त बनाना।' },
        lang,
      ),
      featuredPrograms,
      impactStats: [
        { label: getLocalizedValue({ en: 'Lives Impacted', hi: 'प्रभावित जीवन' }, lang), value: '10,000+' },
        { label: getLocalizedValue({ en: 'Active Volunteers', hi: 'सक्रिय स्वयंसेवक' }, lang), value: '500+' },
        { label: getLocalizedValue({ en: 'Programs Running', hi: 'चल रहे कार्यक्रम' }, lang), value: '25+' },
        { label: getLocalizedValue({ en: 'Villages Reached', hi: 'पहुंचे गांव' }, lang), value: '120+' },
      ],
      activeCampaigns: campaigns.map((c) => ({
        id: c._id.toString(),
        title: getLocalizedValue(c.name, lang),
        slug: c.slug,
        raised: c.collectedAmountPaise,
        target: c.targetAmountPaise,
        progressPercent: Math.min(100, Math.round((c.collectedAmountPaise / c.targetAmountPaise) * 100)),
      })),
      upcomingEvents: events.map((e) => ({
        id: e._id.toString(),
        slug: e.slug,
        title: getLocalizedValue(e.title, lang),
        date: e.startDate.toISOString(),
        location: e.location,
      })),
      successStories: successStories.map(toDto),
      testimonials: testimonials.map(toDto),
      latestNews: latestNews.map(toDto),
      galleryPreview,
      partners: partners.map(toDto),
    });
  }

  async getPage(req: Request, res: Response) {
    const page = await CmsPageModel.findOne({ slug: req.params.slug, status: 'published' });
    if (!page) throw new AppError(404, 'Page not found.', 'NOT_FOUND');
    sendSuccess(res, toDto(page));
  }

  async listPages(req: Request, res: Response) {
    const pages = await CmsPageModel.find({ status: 'published' }).select('slug pageType title excerpt featuredImage publishedAt');
    sendSuccess(res, pages.map(toDto));
  }

  async getBlog(req: Request, res: Response) {
    const post = await BlogPostModel.findOne({ slug: req.params.slug, status: 'published' });
    if (!post) throw new AppError(404, 'Blog post not found.', 'NOT_FOUND');
    sendSuccess(res, toDto(post));
  }

  async listBlogs(req: Request, res: Response) {
    const posts = await BlogPostModel.find({ status: 'published' })
      .select('slug title excerpt featuredImage author publishedAt tags')
      .sort({ publishedAt: -1 })
      .limit(20);
    sendSuccess(res, posts.map(toDto));
  }

  async getNews(req: Request, res: Response) {
    const post = await NewsPostModel.findOne({ slug: req.params.slug, status: 'published' });
    if (!post) throw new AppError(404, 'News post not found.', 'NOT_FOUND');
    sendSuccess(res, toDto(post));
  }

  async listNews(req: Request, res: Response) {
    const posts = await NewsPostModel.find({ status: 'published' })
      .select('slug title excerpt featuredImage author publishedAt')
      .sort({ publishedAt: -1 })
      .limit(20);
    sendSuccess(res, posts.map(toDto));
  }

  async listTeam(req: Request, res: Response) {
    const type = req.query.type as string | undefined;
    const filter = type ? { memberType: type, isPublished: true } : { isPublished: true };
    const members = await TeamMemberModel.find(filter).sort({ sortOrder: 1 });
    sendSuccess(res, members.map(toDto));
  }

  async listFaqs(_req: Request, res: Response) {
    const faqs = await FaqModel.find({ isPublished: true }).sort({ sortOrder: 1 });
    sendSuccess(res, faqs.map(toDto));
  }

  async listTestimonials(_req: Request, res: Response) {
    const items = await TestimonialModel.find({ isPublished: true }).sort({ sortOrder: 1 });
    sendSuccess(res, items.map(toDto));
  }

  async listGalleries(_req: Request, res: Response) {
    const galleries = await GalleryModel.find({ isPublished: true }).sort({ createdAt: -1 });
    sendSuccess(res, galleries.map(toDto));
  }

  async listStories(req: Request, res: Response) {
    const stories = await SuccessStoryModel.find({ status: 'published' })
      .select('slug title excerpt featuredImage program publishedAt')
      .sort({ publishedAt: -1 });
    sendSuccess(res, stories.map(toDto));
  }

  async getStory(req: Request, res: Response) {
    const story = await SuccessStoryModel.findOne({ slug: req.params.slug, status: 'published' });
    if (!story) throw new AppError(404, 'Story not found.', 'NOT_FOUND');
    sendSuccess(res, toDto(story));
  }

  async getSitemap(_req: Request, res: Response) {
    const [pages, blogs, news, stories] = await Promise.all([
      CmsPageModel.find({ status: 'published' }).select('slug updatedAt'),
      BlogPostModel.find({ status: 'published' }).select('slug updatedAt'),
      NewsPostModel.find({ status: 'published' }).select('slug updatedAt'),
      SuccessStoryModel.find({ status: 'published' }).select('slug updatedAt'),
    ]);

    const staticPaths = [
      '/', '/about', '/our-story', '/mission', '/management-team', '/board-members',
      '/programs', '/projects', '/impact', '/success-stories', '/events', '/campaigns',
      '/donate', '/become-a-member', '/volunteer', '/partner-with-us',
      '/annual-reports', '/audit-reports', '/financial-transparency', '/policies',
      '/blog', '/news', '/gallery', '/videos', '/faqs', '/contact', '/verify',
      '/privacy-policy', '/terms', '/refund-policy',
    ];

    sendSuccess(res, {
      static: staticPaths,
      pages: pages.map((p) => ({ slug: p.slug, updatedAt: p.updatedAt })),
      blogs: blogs.map((b) => ({ slug: b.slug, updatedAt: b.updatedAt })),
      news: news.map((n) => ({ slug: n.slug, updatedAt: n.updatedAt })),
      stories: stories.map((s) => ({ slug: s.slug, updatedAt: s.updatedAt })),
    });
  }

  async listMembershipPlans(_req: Request, res: Response) {
    const plans = await listMembershipPlans(true);
    sendSuccess(res, plans);
  }

  async verifyMember(req: Request, res: Response) {
    const data = await verifyMemberPublic(getRouteParam(req, 'code'));
    sendSuccess(res, data);
  }

  async verifyCertificate(req: Request, res: Response) {
    const data = await verifyCertificatePublic(getRouteParam(req, 'code'));
    sendSuccess(res, data);
  }

  async verifyDonation(req: Request, res: Response) {
    const data = await verifyDonationPublic(getRouteParam(req, 'receiptNumber'));
    sendSuccess(res, data);
  }

  async listVolunteerOpportunities(_req: Request, res: Response) {
    const opportunities = await listPublicOpportunities();
    sendSuccess(res, opportunities);
  }

  async listEvents(_req: Request, res: Response) {
    const events = await PublicEventModel.find({ isPublished: true }).sort({ startDate: 1 }).limit(50);
    sendSuccess(res, events.map(toDto));
  }

  async getEvent(req: Request, res: Response) {
    const event = await PublicEventModel.findOne({ slug: req.params.slug, isPublished: true });
    if (!event) throw new AppError(404, 'Event not found.', 'NOT_FOUND');
    sendSuccess(res, toDto(event));
  }

  async listPartners(_req: Request, res: Response) {
    const partners = await PartnerModel.find({ isPublished: true }).sort({ sortOrder: 1 });
    sendSuccess(res, partners.map(toDto));
  }

  async listVideos(_req: Request, res: Response) {
    const videos = await VideoModel.find({ isPublished: true }).sort({ sortOrder: 1 });
    sendSuccess(res, videos.map(toDto));
  }
}

export const publicController = new PublicController();
