import type { Types } from 'mongoose';
import { SessionModel, type ISession } from './session.model.js';
import { hashToken } from '../../utils/crypto.js';
import { getRefreshTokenExpiryDate } from '../../utils/jwt.js';
import { v4 as uuidv4 } from 'uuid';

export interface CreateSessionInput {
  userId: Types.ObjectId;
  refreshToken: string;
  deviceInfo?: string;
  ipAddress?: string;
  userAgent?: string;
  familyId?: string;
}

export async function createSession(input: CreateSessionInput): Promise<ISession> {
  const expiresAt = getRefreshTokenExpiryDate();
  return SessionModel.create({
    userId: input.userId,
    refreshTokenHash: hashToken(input.refreshToken),
    familyId: input.familyId ?? uuidv4(),
    deviceInfo: input.deviceInfo,
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
    expiresAt,
    lastActiveAt: new Date(),
  });
}

export async function findSessionByRefreshToken(refreshToken: string): Promise<ISession | null> {
  return SessionModel.findOne({
    refreshTokenHash: hashToken(refreshToken),
    isRevoked: false,
    expiresAt: { $gt: new Date() },
  });
}

export async function rotateSessionRefreshToken(
  session: ISession,
  newRefreshToken: string,
): Promise<ISession> {
  session.refreshTokenHash = hashToken(newRefreshToken);
  session.lastActiveAt = new Date();
  await session.save();
  return session;
}

export async function revokeSession(sessionId: string, reason: string): Promise<void> {
  await SessionModel.findByIdAndUpdate(sessionId, {
    isRevoked: true,
    revokedAt: new Date(),
    revokedReason: reason,
  });
}

export async function revokeSessionFamily(familyId: string, reason: string): Promise<void> {
  await SessionModel.updateMany(
    { familyId, isRevoked: false },
    { isRevoked: true, revokedAt: new Date(), revokedReason: reason },
  );
}

export async function revokeAllUserSessions(userId: string, reason: string): Promise<void> {
  await SessionModel.updateMany(
    { userId, isRevoked: false },
    { isRevoked: true, revokedAt: new Date(), revokedReason: reason },
  );
}

export async function getUserSessions(userId: string) {
  return SessionModel.find({
    userId,
    isRevoked: false,
    expiresAt: { $gt: new Date() },
  }).sort({ lastActiveAt: -1 });
}

export async function getSessionById(sessionId: string): Promise<ISession | null> {
  return SessionModel.findById(sessionId);
}
