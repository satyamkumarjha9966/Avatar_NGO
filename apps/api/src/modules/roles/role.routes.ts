import { Router } from 'express';
import { roleController } from './role.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';

const router = Router();

router.use(authenticate);

router.get('/', requirePermission('roles.view'), (req, res, next) => {
  roleController.listRoles(req, res).catch(next);
});

router.get('/permissions', requirePermission('roles.view'), (req, res, next) => {
  roleController.listPermissions(req, res).catch(next);
});

router.get('/:id', requirePermission('roles.view'), (req, res, next) => {
  roleController.getRole(req, res).catch(next);
});

export default router;
