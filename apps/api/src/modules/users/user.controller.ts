import type { Request, Response } from 'express';
import { z } from 'zod';
import { objectIdSchema, paginationQuerySchema } from '@avataar/shared-validation';
import { findUserById, listUsers, getUserRoles } from './user.repository.js';
import { RoleModel } from '../roles/role.model.js';
import { sendSuccess } from '../../shared/response.js';
import { buildAuthUser } from '../../utils/auth-helpers.js';
import { createAuditLog, auditFromRequest } from '../audit/audit.service.js';
import { AppError } from '../../middleware/error-handler.js';

const updateUserSchema = z.object({
  name: z.string().min(2).optional(),
  preferredLanguage: z.enum(['en', 'hi']).optional(),
  roleIds: z.array(objectIdSchema).optional(),
  isActive: z.boolean().optional(),
});

export class UserController {
  async list(req: Request, res: Response) {
    const query = paginationQuerySchema.parse(req.query);
    const { items, total } = await listUsers(query.page, query.limit, query.search);

    const users = await Promise.all(
      items.map(async (user) => {
        const roles = await RoleModel.find({ _id: { $in: user.roles } });
        return buildAuthUser(user as never, roles);
      }),
    );

    sendSuccess(res, users, 'Users retrieved.', 200, {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    });
  }

  async getById(req: Request, res: Response) {
    const user = await findUserById(String(req.params.id));
    if (!user) throw new AppError(404, 'User not found.', 'USER_NOT_FOUND');
    const roles = await getUserRoles(user);
    sendSuccess(res, buildAuthUser(user, roles));
  }

  async update(req: Request, res: Response) {
    const input = updateUserSchema.parse(req.body);
    const user = await findUserById(String(req.params.id));
    if (!user) throw new AppError(404, 'User not found.', 'USER_NOT_FOUND');

    if (input.name) user.name = input.name;
    if (input.preferredLanguage) user.preferredLanguage = input.preferredLanguage;
    if (input.roleIds) user.roles = input.roleIds as never;
    if (input.isActive !== undefined) user.isActive = input.isActive;

    await user.save();

    await createAuditLog(auditFromRequest(req, {
      action: 'user.updated',
      entityType: 'User',
      entityId: user._id.toString(),
      afterSummary: JSON.stringify({ name: user.name, isActive: user.isActive }),
    }));

    const roles = await getUserRoles(user);
    sendSuccess(res, buildAuthUser(user, roles), 'User updated.');
  }

  async deactivate(req: Request, res: Response) {
    const user = await findUserById(String(req.params.id));
    if (!user) throw new AppError(404, 'User not found.', 'USER_NOT_FOUND');

    user.isActive = false;
    await user.save();

    await createAuditLog(auditFromRequest(req, {
      action: 'user.deactivated',
      entityType: 'User',
      entityId: user._id.toString(),
    }));

    sendSuccess(res, null, 'User deactivated.');
  }
}

export const userController = new UserController();
