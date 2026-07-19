import { Router } from 'express';
import { volunteerController } from './volunteer.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';

const router = Router();

// Applications
router.get(
  '/applications',
  authenticate,
  requirePermission('volunteers.view'),
  (req, res, next) => volunteerController.listApplications(req, res).catch(next),
);
router.get(
  '/applications/me',
  authenticate,
  (req, res, next) => volunteerController.myApplications(req, res).catch(next),
);
router.post(
  '/applications',
  authenticate,
  (req, res, next) => volunteerController.submitApplication(req, res).catch(next),
);
router.get(
  '/applications/:id',
  authenticate,
  (req, res, next) => volunteerController.getApplication(req, res).catch(next),
);
router.post(
  '/applications/:id/review',
  authenticate,
  requirePermission('volunteers.review'),
  (req, res, next) => volunteerController.startReview(req, res).catch(next),
);
router.post(
  '/applications/:id/approve',
  authenticate,
  requirePermission('volunteers.review'),
  (req, res, next) => volunteerController.approveApplication(req, res).catch(next),
);
router.post(
  '/applications/:id/reject',
  authenticate,
  requirePermission('volunteers.review'),
  (req, res, next) => volunteerController.rejectApplication(req, res).catch(next),
);
router.post(
  '/applications/:id/notes',
  authenticate,
  requirePermission('volunteers.review'),
  (req, res, next) => volunteerController.addNote(req, res).catch(next),
);

// Opportunities
router.get(
  '/opportunities',
  authenticate,
  requirePermission('volunteers.view'),
  (req, res, next) => volunteerController.listOpportunities(req, res).catch(next),
);
router.post(
  '/opportunities',
  authenticate,
  requirePermission('volunteers.assign'),
  (req, res, next) => volunteerController.createOpportunity(req, res).catch(next),
);
router.get(
  '/opportunities/:id',
  authenticate,
  requirePermission('volunteers.view'),
  (req, res, next) => volunteerController.getOpportunity(req, res).catch(next),
);
router.patch(
  '/opportunities/:id',
  authenticate,
  requirePermission('volunteers.assign'),
  (req, res, next) => volunteerController.updateOpportunity(req, res).catch(next),
);

// Assignments
router.get(
  '/assignments',
  authenticate,
  requirePermission('volunteers.view'),
  (req, res, next) => volunteerController.listAssignments(req, res).catch(next),
);
router.post(
  '/assignments',
  authenticate,
  requirePermission('volunteers.assign'),
  (req, res, next) => volunteerController.assignVolunteer(req, res).catch(next),
);

// Attendance & hours
router.post(
  '/attendance',
  authenticate,
  requirePermission('volunteers.assign'),
  (req, res, next) => volunteerController.recordAttendance(req, res).catch(next),
);
router.post(
  '/hours',
  authenticate,
  requirePermission('volunteers.assign'),
  (req, res, next) => volunteerController.logHours(req, res).catch(next),
);

// Volunteers
router.get(
  '/me',
  authenticate,
  (req, res, next) => volunteerController.myProfile(req, res).catch(next),
);
router.get(
  '/',
  authenticate,
  requirePermission('volunteers.view'),
  (req, res, next) => volunteerController.listVolunteers(req, res).catch(next),
);
router.get(
  '/:id',
  authenticate,
  requirePermission('volunteers.view'),
  (req, res, next) => volunteerController.getVolunteer(req, res).catch(next),
);

export default router;
