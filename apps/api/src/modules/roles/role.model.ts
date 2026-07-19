import { Schema, model, type Document } from 'mongoose';
import type { RoleName } from '@avataar/shared-config';

export interface IRole extends Document {
  name: RoleName;
  displayName: string;
  description: string;
  permissions: string[];
  isSystem: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const roleSchema = new Schema<IRole>(
  {
    name: { type: String, required: true, unique: true, index: true },
    displayName: { type: String, required: true },
    description: { type: String, default: '' },
    permissions: [{ type: String }],
    isSystem: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

export const RoleModel = model<IRole>('Role', roleSchema);
