import { Router } from 'express';
import { membershipController } from './membership.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';

const router = Router();

// Membership Plans (admin)
router.get(
  '/',
  authenticate,
  requirePermission('members.view'),
  (req, res, next) => membershipController.listPlans(req, res).catch(next),
);
router.post(
  '/',
  authenticate,
  requirePermission('members.approve'),
  (req, res, next) => membershipController.createPlan(req, res).catch(next),
);
router.get(
  '/:id',
  authenticate,
  requirePermission('members.view'),
  (req, res, next) => membershipController.getPlan(req, res).catch(next),
);
router.patch(
  '/:id',
  authenticate,
  requirePermission('members.approve'),
  (req, res, next) => membershipController.updatePlan(req, res).catch(next),
);
router.delete(
  '/:id',
  authenticate,
  requirePermission('members.approve'),
  (req, res, next) => membershipController.deactivatePlan(req, res).catch(next),
);

export default router;
