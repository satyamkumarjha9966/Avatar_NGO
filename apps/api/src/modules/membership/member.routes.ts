import { Router } from 'express';
import { membershipController } from './membership.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';

const router = Router();

router.get(
  '/',
  authenticate,
  requirePermission('members.view'),
  (req, res, next) => membershipController.listMembers(req, res).catch(next),
);
router.get(
  '/me',
  authenticate,
  (req, res, next) => membershipController.myProfile(req, res).catch(next),
);
router.get(
  '/me/id-card',
  authenticate,
  (req, res, next) => membershipController.downloadIdCard(req, res).catch(next),
);
router.get(
  '/me/certificate',
  authenticate,
  (req, res, next) => membershipController.downloadCertificate(req, res).catch(next),
);
router.get(
  '/:id',
  authenticate,
  requirePermission('members.view'),
  (req, res, next) => membershipController.getMember(req, res).catch(next),
);
router.post(
  '/:id/suspend',
  authenticate,
  requirePermission('members.approve'),
  (req, res, next) => membershipController.suspendMember(req, res).catch(next),
);
router.post(
  '/:id/cancel',
  authenticate,
  requirePermission('members.approve'),
  (req, res, next) => membershipController.cancelMember(req, res).catch(next),
);
router.post(
  '/:id/regenerate-documents',
  authenticate,
  requirePermission('members.approve'),
  (req, res, next) => membershipController.regenerateDocuments(req, res).catch(next),
);
router.get(
  '/:id/id-card',
  authenticate,
  requirePermission('members.view'),
  (req, res, next) => membershipController.downloadIdCard(req, res).catch(next),
);
router.get(
  '/:id/certificate',
  authenticate,
  requirePermission('members.view'),
  (req, res, next) => membershipController.downloadCertificate(req, res).catch(next),
);

export default router;
