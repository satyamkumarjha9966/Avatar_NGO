import { Router } from 'express';
import { settingsController } from './settings.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';

const router = Router();

router.get('/', authenticate, requirePermission('settings.manage'), (req, res, next) => {
  settingsController.get(req, res).catch(next);
});

router.patch('/', authenticate, requirePermission('settings.manage'), (req, res, next) => {
  settingsController.update(req, res).catch(next);
});

export default router;
