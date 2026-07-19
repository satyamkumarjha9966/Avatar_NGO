import { Router } from 'express';
import { meetingController } from './meeting.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';

const router = Router();
const canView = [authenticate, requirePermission('meetings.view')] as const;
const canCreate = [authenticate, requirePermission('meetings.create')] as const;
const canUpdate = [authenticate, requirePermission('meetings.update')] as const;
const canManageDocuments = [authenticate, requirePermission('meetings.manage_documents')] as const;

router.get('/documents', ...canView, (req, res, next) => meetingController.listDocuments(req, res).catch(next));
router.post('/documents', ...canManageDocuments, (req, res, next) => meetingController.createDocument(req, res).catch(next));
router.patch('/documents/:id', ...canManageDocuments, (req, res, next) => meetingController.updateDocument(req, res).catch(next));

router.get('/', ...canView, (req, res, next) => meetingController.list(req, res).catch(next));
router.post('/', ...canCreate, (req, res, next) => meetingController.create(req, res).catch(next));
router.get('/:id', ...canView, (req, res, next) => meetingController.getById(req, res).catch(next));
router.patch('/:id', ...canUpdate, (req, res, next) => meetingController.update(req, res).catch(next));

router.get('/:id/agenda', ...canView, (req, res, next) => meetingController.listAgenda(req, res).catch(next));
router.post('/:id/agenda', ...canCreate, (req, res, next) => meetingController.createAgenda(req, res).catch(next));
router.patch('/agenda/:agendaId', ...canUpdate, (req, res, next) => meetingController.updateAgenda(req, res).catch(next));

router.get('/:id/minutes', ...canView, (req, res, next) => meetingController.listMinutes(req, res).catch(next));
router.post('/:id/minutes', ...canCreate, (req, res, next) => meetingController.createMinute(req, res).catch(next));
router.patch('/minutes/:minuteId', ...canUpdate, (req, res, next) => meetingController.updateMinute(req, res).catch(next));

router.get('/:id/decisions', ...canView, (req, res, next) => meetingController.listDecisions(req, res).catch(next));
router.post('/:id/decisions', ...canCreate, (req, res, next) => meetingController.createDecision(req, res).catch(next));
router.patch('/decisions/:decisionId', ...canUpdate, (req, res, next) => meetingController.updateDecision(req, res).catch(next));

router.get('/:id/action-items', ...canView, (req, res, next) => meetingController.listActionItems(req, res).catch(next));
router.post('/:id/action-items', ...canCreate, (req, res, next) => meetingController.createActionItem(req, res).catch(next));
router.patch('/action-items/:itemId', ...canUpdate, (req, res, next) => meetingController.updateActionItem(req, res).catch(next));

export default router;
