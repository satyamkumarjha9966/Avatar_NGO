import { Router } from 'express';
import { donationController } from './donation.controller.js';
import { authenticate, optionalAuthenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';

const router = Router();

router.post(
  '/',
  optionalAuthenticate,
  (req, res, next) => donationController.create(req, res).catch(next),
);
router.post(
  '/offline',
  authenticate,
  requirePermission('donations.create_offline'),
  (req, res, next) => donationController.createOffline(req, res).catch(next),
);
router.get(
  '/',
  authenticate,
  requirePermission('donations.view'),
  (req, res, next) => donationController.list(req, res).catch(next),
);
router.get(
  '/me',
  authenticate,
  (req, res, next) => donationController.myDonations(req, res).catch(next),
);
router.get(
  '/:id',
  authenticate,
  requirePermission('donations.view'),
  (req, res, next) => donationController.getById(req, res).catch(next),
);
router.post(
  '/:id/payment-order',
  optionalAuthenticate,
  (req, res, next) => donationController.createPaymentOrder(req, res).catch(next),
);
router.get(
  '/:id/receipt',
  authenticate,
  (req, res, next) => donationController.downloadReceipt(req, res).catch(next),
);
router.post(
  '/:id/refund',
  authenticate,
  requirePermission('donations.refund'),
  (req, res, next) => donationController.refund(req, res).catch(next),
);

export default router;
