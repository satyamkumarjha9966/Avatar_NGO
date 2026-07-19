import type { Request, Response } from 'express';
import { listRoles, listPermissions, findRoleById } from './role.repository.js';
import { sendSuccess } from '../../shared/response.js';
import { AppError } from '../../middleware/error-handler.js';

export class RoleController {
  async listRoles(_req: Request, res: Response) {
    const roles = await listRoles();
    sendSuccess(res, roles);
  }

  async getRole(req: Request, res: Response) {
    const role = await findRoleById(String(req.params.id));
    if (!role) throw new AppError(404, 'Role not found.', 'ROLE_NOT_FOUND');
    sendSuccess(res, role);
  }

  async listPermissions(_req: Request, res: Response) {
    const permissions = await listPermissions();
    sendSuccess(res, permissions);
  }
}

export const roleController = new RoleController();
