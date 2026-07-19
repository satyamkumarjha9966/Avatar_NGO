import type { Request, Response } from 'express';
import { sendSuccess } from '../../shared/response.js';
import { getRouteParam } from '../../utils/route-params.js';
import {
  listNotifications,
  getUnreadCount,
  markNotificationRead,
  markNotificationsRead,
  getOrCreatePreferences,
  updatePreferences,
} from './notification.service.js';

export class NotificationController {
  async list(req: Request, res: Response) {
    const result = await listNotifications(req.user!.id, req.query);
    sendSuccess(res, result.items, 'Notifications retrieved.', 200, result.meta);
  }

  async unreadCount(req: Request, res: Response) {
    const count = await getUnreadCount(req.user!.id);
    sendSuccess(res, { count });
  }

  async markRead(req: Request, res: Response) {
    const notification = await markNotificationRead(req.user!.id, getRouteParam(req, 'id'));
    sendSuccess(res, notification, 'Notification marked as read.');
  }

  async markAllRead(req: Request, res: Response) {
    const result = await markNotificationsRead(req.user!.id, req.body);
    sendSuccess(res, result, 'Notifications updated.');
  }

  async getPreferences(req: Request, res: Response) {
    const preferences = await getOrCreatePreferences(req.user!.id);
    sendSuccess(res, preferences);
  }

  async updatePreferences(req: Request, res: Response) {
    const preferences = await updatePreferences(req.user!.id, req.body);
    sendSuccess(res, preferences, 'Notification preferences updated.');
  }
}

export const notificationController = new NotificationController();
