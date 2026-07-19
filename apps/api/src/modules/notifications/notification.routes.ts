import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { notificationController } from './notification.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', (req, res, next) => notificationController.list(req, res).catch(next));
router.get('/unread-count', (req, res, next) => notificationController.unreadCount(req, res).catch(next));
router.get('/preferences', (req, res, next) => notificationController.getPreferences(req, res).catch(next));
router.patch('/preferences', (req, res, next) => notificationController.updatePreferences(req, res).catch(next));
router.post('/read-all', (req, res, next) => notificationController.markAllRead(req, res).catch(next));
router.post('/:id/read', (req, res, next) => notificationController.markRead(req, res).catch(next));

export default router;
