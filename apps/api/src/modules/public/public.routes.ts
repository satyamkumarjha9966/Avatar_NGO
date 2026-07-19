import { Router } from 'express';
import { publicController } from './public.controller.js';
import { campaignController } from '../campaigns/campaign.controller.js';
import { programController } from '../programs/program.controller.js';

const router = Router();

router.get('/settings', (req, res, next) => publicController.getSettings(req, res).catch(next));
router.get('/home', (req, res, next) => publicController.getHome(req, res).catch(next));
router.get('/sitemap', (req, res, next) => publicController.getSitemap(req, res).catch(next));

router.get('/pages', (req, res, next) => publicController.listPages(req, res).catch(next));
router.get('/pages/:slug', (req, res, next) => publicController.getPage(req, res).catch(next));

router.get('/blogs', (req, res, next) => publicController.listBlogs(req, res).catch(next));
router.get('/blogs/:slug', (req, res, next) => publicController.getBlog(req, res).catch(next));

router.get('/news', (req, res, next) => publicController.listNews(req, res).catch(next));
router.get('/news/:slug', (req, res, next) => publicController.getNews(req, res).catch(next));

router.get('/team', (req, res, next) => publicController.listTeam(req, res).catch(next));
router.get('/faqs', (req, res, next) => publicController.listFaqs(req, res).catch(next));
router.get('/testimonials', (req, res, next) => publicController.listTestimonials(req, res).catch(next));
router.get('/galleries', (req, res, next) => publicController.listGalleries(req, res).catch(next));

router.get('/success-stories', (req, res, next) => publicController.listStories(req, res).catch(next));
router.get('/success-stories/:slug', (req, res, next) => publicController.getStory(req, res).catch(next));

router.get('/membership-plans', (req, res, next) => publicController.listMembershipPlans(req, res).catch(next));
router.get('/campaigns', (req, res, next) => campaignController.listPublic(req, res).catch(next));
router.get('/campaigns/:slug', (req, res, next) => campaignController.getPublic(req, res).catch(next));
router.get('/programs', (req, res, next) => programController.listPublic(req, res).catch(next));
router.get('/programs/:slug', (req, res, next) => programController.getPublic(req, res).catch(next));
router.get('/verify/member/:code', (req, res, next) => publicController.verifyMember(req, res).catch(next));
router.get('/verify/certificate/:code', (req, res, next) => publicController.verifyCertificate(req, res).catch(next));
router.get('/verify/donation/:receiptNumber', (req, res, next) => publicController.verifyDonation(req, res).catch(next));
router.get('/volunteer-opportunities', (req, res, next) => publicController.listVolunteerOpportunities(req, res).catch(next));
router.get('/events', (req, res, next) => publicController.listEvents(req, res).catch(next));
router.get('/events/:slug', (req, res, next) => publicController.getEvent(req, res).catch(next));
router.get('/partners', (req, res, next) => publicController.listPartners(req, res).catch(next));
router.get('/videos', (req, res, next) => publicController.listVideos(req, res).catch(next));

export default router;
