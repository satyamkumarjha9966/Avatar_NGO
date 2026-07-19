import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requireAnyRole } from '../../middleware/authorize.js';
import { adminController } from './admin.controller.js';

const router = Router();
const canAccessAdmin = [authenticate, requireAnyRole('super_admin', 'ngo_admin')] as const;

router.get('/stats', ...canAccessAdmin, (req, res, next) => adminController.stats(req, res).catch(next));

export default router;
