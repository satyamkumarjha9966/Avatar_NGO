import { Router } from 'express';
import { reportController } from './report.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';

const router = Router();
const canView = [authenticate, requirePermission('reports.view')] as const;
const canExport = [authenticate, requirePermission('reports.export')] as const;

router.get('/dashboard', ...canView, (req, res, next) => reportController.dashboard(req, res).catch(next));
router.get('/export/donations', ...canExport, (req, res, next) => reportController.exportDonations(req, res).catch(next));
router.get('/export/members', ...canExport, (req, res, next) => reportController.exportMembers(req, res).catch(next));
router.get('/export/expenses', ...canExport, (req, res, next) => reportController.exportExpenses(req, res).catch(next));
router.get('/export/pdf', ...canExport, (req, res, next) => reportController.exportPdf(req, res).catch(next));

export default router;
