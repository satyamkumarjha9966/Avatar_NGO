import { RoleModel } from './role.model.js';
import { PermissionModel } from './permission.model.js';
import type { RoleName } from '@avataar/shared-config';

export async function findRoleByName(name: RoleName) {
  return RoleModel.findOne({ name, isActive: true });
}

export async function listRoles() {
  return RoleModel.find({ isActive: true }).sort({ displayName: 1 });
}

export async function listPermissions() {
  return PermissionModel.find().sort({ category: 1, name: 1 });
}

export async function findRoleById(id: string) {
  return RoleModel.findById(id);
}
