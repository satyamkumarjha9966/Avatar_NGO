import type { Types } from 'mongoose';
import { UserModel, type IUser } from './user.model.js';
import { RoleModel, type IRole } from '../roles/role.model.js';

export async function findUserByEmail(email: string, includeSecrets = false) {
  const query = UserModel.findOne({ email: email.toLowerCase() });
  if (includeSecrets) {
    query.select('+passwordHash +emailVerificationTokenHash +passwordResetTokenHash +totpSecret');
  }
  return query.exec();
}

export async function findUserById(userId: string, includeSecrets = false) {
  const query = UserModel.findById(userId);
  if (includeSecrets) {
    query.select('+passwordHash +emailVerificationTokenHash +passwordResetTokenHash +totpSecret');
  }
  return query.exec();
}

export async function createUser(data: {
  name: string;
  email: string;
  passwordHash: string;
  roles: Types.ObjectId[];
  preferredLanguage: 'en' | 'hi';
  emailVerified?: boolean;
  mustChangePassword?: boolean;
}): Promise<IUser> {
  return UserModel.create(data);
}

export async function getUserRoles(user: IUser): Promise<IRole[]> {
  return RoleModel.find({ _id: { $in: user.roles }, isActive: true });
}

export async function listUsers(page: number, limit: number, search?: string) {
  const filter = search
    ? { $or: [{ name: { $regex: search, $options: 'i' } }, { email: { $regex: search, $options: 'i' } }] }
    : {};

  const [items, total] = await Promise.all([
    UserModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    UserModel.countDocuments(filter),
  ]);

  return { items, total };
}
