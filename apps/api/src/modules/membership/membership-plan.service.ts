import type { Request } from 'express';
import type { Types } from 'mongoose';
import {
  createMembershipPlanSchema,
  updateMembershipPlanSchema,
  membershipPaginationQuerySchema,
} from '@avataar/shared-validation';
import { AppError } from '../../middleware/error-handler.js';
import { auditFromRequest, createAuditLog } from '../audit/audit.service.js';
import { MembershipPlanModel } from './membership-plan.model.js';
import { toPlanDto } from './membership.mappers.js';
import { buildPaginationMeta } from '../../shared/mappers.js';

export async function listMembershipPlans(activeOnly = false) {
  const filter = activeOnly ? { isActive: true } : {};
  const plans = await MembershipPlanModel.find(filter).sort({ sortOrder: 1, createdAt: 1 });
  return plans.map(toPlanDto);
}

export async function getMembershipPlanById(id: string) {
  const plan = await MembershipPlanModel.findById(id);
  if (!plan) throw new AppError(404, 'Membership plan not found.', 'PLAN_NOT_FOUND');
  return plan;
}

export async function createMembershipPlan(input: unknown, req: Request) {
  const data = createMembershipPlanSchema.parse(input);
  const existing = await MembershipPlanModel.findOne({ slug: data.slug });
  if (existing) throw new AppError(409, 'Plan slug already exists.', 'SLUG_EXISTS');

  const plan = await MembershipPlanModel.create(data);
  await createAuditLog(auditFromRequest(req, {
    action: 'membership_plan.create',
    entityType: 'MembershipPlan',
    entityId: plan._id.toString(),
    afterSummary: plan.slug,
  }));
  return toPlanDto(plan);
}

export async function updateMembershipPlan(id: string, input: unknown, req: Request) {
  const data = updateMembershipPlanSchema.parse(input);
  const plan = await getMembershipPlanById(id);
  if (data.slug && data.slug !== plan.slug) {
    const existing = await MembershipPlanModel.findOne({ slug: data.slug });
    if (existing) throw new AppError(409, 'Plan slug already exists.', 'SLUG_EXISTS');
  }
  Object.assign(plan, data);
  await plan.save();
  await createAuditLog(auditFromRequest(req, {
    action: 'membership_plan.update',
    entityType: 'MembershipPlan',
    entityId: plan._id.toString(),
  }));
  return toPlanDto(plan);
}

export async function deactivateMembershipPlan(id: string, req: Request) {
  const plan = await getMembershipPlanById(id);
  plan.isActive = false;
  await plan.save();
  await createAuditLog(auditFromRequest(req, {
    action: 'membership_plan.deactivate',
    entityType: 'MembershipPlan',
    entityId: plan._id.toString(),
  }));
  return toPlanDto(plan);
}

export async function listPlansPaginated(query: unknown) {
  const { page, limit, search, status } = membershipPaginationQuerySchema.parse(query);
  const filter: Record<string, unknown> = {};
  if (status === 'active') filter.isActive = true;
  if (status === 'inactive') filter.isActive = false;
  if (search) {
    filter.$or = [
      { 'name.en': { $regex: search, $options: 'i' } },
      { slug: { $regex: search, $options: 'i' } },
    ];
  }
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    MembershipPlanModel.find(filter).sort({ sortOrder: 1 }).skip(skip).limit(limit),
    MembershipPlanModel.countDocuments(filter),
  ]);
  return { items: items.map(toPlanDto), meta: buildPaginationMeta(page, limit, total) };
}

export function buildPlanSnapshot(plan: Awaited<ReturnType<typeof getMembershipPlanById>>) {
  return {
    name: plan.name,
    planType: plan.planType,
    duration: plan.duration,
    durationMonths: plan.durationMonths,
    feeAmountPaise: plan.feeAmountPaise,
  };
}

export type PlanDoc = Awaited<ReturnType<typeof getMembershipPlanById>>;
