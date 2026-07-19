import { Router } from 'express';
import { campaignController } from './campaign.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';

const router = Router();
const canManage = [authenticate, requirePermission('programs.create')] as const;

router.get('/', ...canManage, (req, res, next) => campaignController.list(req, res).catch(next));
router.post('/', ...canManage, (req, res, next) => campaignController.create(req, res).catch(next));
router.patch('/:id', ...canManage, (req, res, next) => campaignController.update(req, res).catch(next));
router.post('/:id/publish', authenticate, requirePermission('programs.publish'), (req, res, next) => campaignController.publish(req, res).catch(next));
router.post('/:id/updates', ...canManage, (req, res, next) => campaignController.addUpdate(req, res).catch(next));

export default router;
