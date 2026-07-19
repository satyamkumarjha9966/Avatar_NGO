import { Router } from 'express';
import { membershipController } from '../membership/membership.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';

const router = Router();

router.get(
  '/me',
  authenticate,
  (req, res, next) => membershipController.myRenewals(req, res).catch(next),
);
router.post(
  '/',
  authenticate,
  requirePermission('members.renew'),
  (req, res, next) => membershipController.initiateRenewal(req, res).catch(next),
);
router.post(
  '/member/:id',
  authenticate,
  (req, res, next) => membershipController.initiateRenewal(req, res).catch(next),
);

export default router;
