import { Router } from 'express';
import { cmsController } from './cms.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';

const router = Router();
const canView = [authenticate, requirePermission('cms.view')] as const;
const canCreate = [authenticate, requirePermission('cms.create')] as const;
const canPublish = [authenticate, requirePermission('cms.publish')] as const;

// Pages
router.get('/pages', ...canView, (req, res, next) => cmsController.listPages(req, res).catch(next));
router.post('/pages', ...canCreate, (req, res, next) => cmsController.createPage(req, res).catch(next));
router.patch('/pages/:id', ...canCreate, (req, res, next) => cmsController.updatePage(req, res).catch(next));
router.post('/pages/:id/publish', ...canPublish, (req, res, next) => cmsController.publishPage(req, res).catch(next));
router.delete('/pages/:id', ...canCreate, (req, res, next) => cmsController.deletePage(req, res).catch(next));

// Blog
router.get('/blogs', ...canView, (req, res, next) => cmsController.listBlogs(req, res).catch(next));
router.post('/blogs', ...canCreate, (req, res, next) => cmsController.createBlog(req, res).catch(next));
router.patch('/blogs/:id', ...canCreate, (req, res, next) => cmsController.updateBlog(req, res).catch(next));
router.post('/blogs/:id/publish', ...canPublish, (req, res, next) => cmsController.publishBlog(req, res).catch(next));

// News
router.get('/news', ...canView, (req, res, next) => cmsController.listNews(req, res).catch(next));
router.post('/news', ...canCreate, (req, res, next) => cmsController.createNews(req, res).catch(next));
router.post('/news/:id/publish', ...canPublish, (req, res, next) => cmsController.publishNews(req, res).catch(next));

// Team
router.get('/team', ...canView, (req, res, next) => cmsController.listTeam(req, res).catch(next));
router.post('/team', ...canCreate, (req, res, next) => cmsController.createTeamMember(req, res).catch(next));

// FAQ
router.get('/faqs', ...canView, (req, res, next) => cmsController.listFaqs(req, res).catch(next));
router.post('/faqs', ...canCreate, (req, res, next) => cmsController.createFaq(req, res).catch(next));

// Testimonials
router.get('/testimonials', ...canView, (req, res, next) => cmsController.listTestimonials(req, res).catch(next));
router.post('/testimonials', ...canCreate, (req, res, next) => cmsController.createTestimonial(req, res).catch(next));

// Gallery
router.get('/galleries', ...canView, (req, res, next) => cmsController.listGalleries(req, res).catch(next));
router.post('/galleries', ...canCreate, (req, res, next) => cmsController.createGallery(req, res).catch(next));

// Success Stories
router.get('/success-stories', ...canView, (req, res, next) => cmsController.listStories(req, res).catch(next));
router.post('/success-stories', ...canCreate, (req, res, next) => cmsController.createStory(req, res).catch(next));
router.post('/success-stories/:id/publish', ...canPublish, (req, res, next) => cmsController.publishStory(req, res).catch(next));

export default router;
