import { Router } from 'express';
import { membershipController } from './membership.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';

const router = Router();

router.get(
  '/',
  authenticate,
  requirePermission('members.view'),
  (req, res, next) => membershipController.listApplications(req, res).catch(next),
);
router.get(
  '/me',
  authenticate,
  (req, res, next) => membershipController.myApplications(req, res).catch(next),
);
router.post(
  '/',
  authenticate,
  (req, res, next) => membershipController.createApplication(req, res).catch(next),
);
router.get(
  '/:id',
  authenticate,
  (req, res, next) => membershipController.getApplication(req, res).catch(next),
);
router.patch(
  '/:id',
  authenticate,
  (req, res, next) => membershipController.updateApplication(req, res).catch(next),
);
router.post(
  '/:id/submit',
  authenticate,
  (req, res, next) => membershipController.submitApplication(req, res).catch(next),
);
router.post(
  '/:id/review',
  authenticate,
  requirePermission('members.review'),
  (req, res, next) => membershipController.startReview(req, res).catch(next),
);
router.post(
  '/:id/request-info',
  authenticate,
  requirePermission('members.review'),
  (req, res, next) => membershipController.requestInfo(req, res).catch(next),
);
router.post(
  '/:id/approve',
  authenticate,
  requirePermission('members.approve'),
  (req, res, next) => membershipController.approveApplication(req, res).catch(next),
);
router.post(
  '/:id/reject',
  authenticate,
  requirePermission('members.reject'),
  (req, res, next) => membershipController.rejectApplication(req, res).catch(next),
);
router.post(
  '/:id/notes',
  authenticate,
  requirePermission('members.review'),
  (req, res, next) => membershipController.addNote(req, res).catch(next),
);
router.post(
  '/:id/payment-order',
  authenticate,
  (req, res, next) => membershipController.createPaymentOrder(req, res).catch(next),
);

export default router;
