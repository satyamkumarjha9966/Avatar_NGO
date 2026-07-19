import type { Request, Response } from 'express';
import { sendSuccess } from '../../shared/response.js';
import { getAdminDashboardStats } from './admin.service.js';

export class AdminController {
  async stats(_req: Request, res: Response) {
    const data = await getAdminDashboardStats();
    sendSuccess(res, data, 'Admin dashboard stats retrieved.');
  }
}

export const adminController = new AdminController();
