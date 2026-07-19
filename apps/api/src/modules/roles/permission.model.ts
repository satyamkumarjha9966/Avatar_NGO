import { Schema, model, type Document, type Types } from 'mongoose';
import type { Permission } from '@avataar/shared-config';

export interface IPermission extends Document {
  key: Permission;
  name: string;
  description: string;
  category: string;
  isSystem: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const permissionSchema = new Schema<IPermission>(
  {
    key: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    description: { type: String, default: '' },
    category: { type: String, required: true, index: true },
    isSystem: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const PermissionModel = model<IPermission>('Permission', permissionSchema);
