import type { Request, Response } from 'express';
import { listAuditLogs } from './audit.service.js';
import { sendSuccess } from '../../shared/response.js';

export class AuditController {
  async list(req: Request, res: Response) {
    const result = await listAuditLogs(req.query);
    sendSuccess(res, result.items, 'Audit logs retrieved.', 200, result.meta);
  }
}

export const auditController = new AuditController();
