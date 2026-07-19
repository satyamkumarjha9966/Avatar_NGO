import { Router } from 'express';
import { userController } from './user.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';

const router = Router();

router.use(authenticate);

router.get('/', requirePermission('users.view'), (req, res, next) => {
  userController.list(req, res).catch(next);
});

router.get('/:id', requirePermission('users.view'), (req, res, next) => {
  userController.getById(req, res).catch(next);
});

router.patch('/:id', requirePermission('users.update'), (req, res, next) => {
  userController.update(req, res).catch(next);
});

router.post('/:id/deactivate', requirePermission('users.deactivate'), (req, res, next) => {
  userController.deactivate(req, res).catch(next);
});

export default router;
