import { Router } from 'express';
import { auditController } from './audit.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';

const router = Router();
const canView = [authenticate, requirePermission('audit.view')] as const;

router.get('/', ...canView, (req, res, next) => auditController.list(req, res).catch(next));

export default router;
