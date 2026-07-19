import type { Request, Response } from 'express';
import {
  listMembershipPlans,
  listPlansPaginated,
  createMembershipPlan,
  updateMembershipPlan,
  deactivateMembershipPlan,
  getMembershipPlanById,
} from './membership-plan.service.js';
import {
  listApplications,
  getMyApplications,
  getApplicationById,
  createApplication,
  updateApplication,
  submitApplication,
  startReview,
  requestAdditionalInfo,
  approveApplication,
  rejectApplication,
  addAdminNote,
  createApplicationPaymentOrder,
  completeApplicationPayment,
  markPaymentSuccessful,
} from './membership-application.service.js';
import {
  listMembers,
  getMemberById,
  getMyMemberProfile,
  suspendMember,
  cancelMember,
  initiateRenewal,
  getMyRenewals,
  regenerateMemberDocuments,
  getMemberDocumentPath,
  verifyMemberPublic,
  verifyCertificatePublic,
  completeRenewalPayment,
} from './member.service.js';
import { sendSuccess } from '../../shared/response.js';
import { verifyRazorpayPaymentSchema } from '@avataar/shared-validation';
import { env } from '../../config/env.js';
import { createReadStream } from 'node:fs';
import { getRouteParam } from '../../utils/route-params.js';

export class MembershipController {
  // Plans
  async listPublicPlans(_req: Request, res: Response) {
    const plans = await listMembershipPlans(true);
    sendSuccess(res, plans);
  }

  async listPlans(req: Request, res: Response) {
    const result = await listPlansPaginated(req.query);
    sendSuccess(res, result.items, 'Plans retrieved.', 200, result.meta);
  }

  async getPlan(req: Request, res: Response) {
    const plan = await getMembershipPlanById(getRouteParam(req, 'id'));
    sendSuccess(res, {
      id: plan._id.toString(),
      name: plan.name,
      description: plan.description,
      slug: plan.slug,
      planType: plan.planType,
      duration: plan.duration,
      durationMonths: plan.durationMonths,
      feeAmountPaise: plan.feeAmountPaise,
      benefits: plan.benefits,
      isActive: plan.isActive,
      sortOrder: plan.sortOrder,
      createdAt: plan.createdAt.toISOString(),
      updatedAt: plan.updatedAt.toISOString(),
    });
  }

  async createPlan(req: Request, res: Response) {
    const plan = await createMembershipPlan(req.body, req);
    sendSuccess(res, plan, 'Membership plan created.', 201);
  }

  async updatePlan(req: Request, res: Response) {
    const plan = await updateMembershipPlan(getRouteParam(req, 'id'), req.body, req);
    sendSuccess(res, plan, 'Membership plan updated.');
  }

  async deactivatePlan(req: Request, res: Response) {
    const plan = await deactivateMembershipPlan(getRouteParam(req, 'id'), req);
    sendSuccess(res, plan, 'Membership plan deactivated.');
  }

  // Applications
  async listApplications(req: Request, res: Response) {
    const result = await listApplications(req.query, req);
    sendSuccess(res, result.items, 'Applications retrieved.', 200, result.meta);
  }

  async myApplications(req: Request, res: Response) {
    const apps = await getMyApplications(req.user!.id);
    sendSuccess(res, apps);
  }

  async getApplication(req: Request, res: Response) {
    const app = await getApplicationById(getRouteParam(req, 'id'), req);
    sendSuccess(res, app);
  }

  async createApplication(req: Request, res: Response) {
    const app = await createApplication(req.body, req);
    sendSuccess(res, app, 'Application created.', 201);
  }

  async updateApplication(req: Request, res: Response) {
    const app = await updateApplication(getRouteParam(req, 'id'), req.body, req);
    sendSuccess(res, app, 'Application updated.');
  }

  async submitApplication(req: Request, res: Response) {
    const app = await submitApplication(getRouteParam(req, 'id'), req);
    sendSuccess(res, app, 'Application submitted.');
  }

  async startReview(req: Request, res: Response) {
    const app = await startReview(getRouteParam(req, 'id'), req);
    sendSuccess(res, app, 'Review started.');
  }

  async requestInfo(req: Request, res: Response) {
    const app = await requestAdditionalInfo(getRouteParam(req, 'id'), req.body, req);
    sendSuccess(res, app, 'Additional information requested.');
  }

  async approveApplication(req: Request, res: Response) {
    const result = await approveApplication(getRouteParam(req, 'id'), req);
    sendSuccess(res, result, 'Application approved.');
  }

  async rejectApplication(req: Request, res: Response) {
    const app = await rejectApplication(getRouteParam(req, 'id'), req.body, req);
    sendSuccess(res, app, 'Application rejected.');
  }

  async addNote(req: Request, res: Response) {
    const app = await addAdminNote(getRouteParam(req, 'id'), req.body, req);
    sendSuccess(res, app, 'Note added.');
  }

  async createPaymentOrder(req: Request, res: Response) {
    const result = await createApplicationPaymentOrder(getRouteParam(req, 'id'), req);
    sendSuccess(res, result, 'Payment order created.');
  }

  // Members
  async listMembers(req: Request, res: Response) {
    const result = await listMembers(req.query);
    sendSuccess(res, result.items, 'Members retrieved.', 200, result.meta);
  }

  async getMember(req: Request, res: Response) {
    const member = await getMemberById(getRouteParam(req, 'id'));
    sendSuccess(res, member);
  }

  async myProfile(req: Request, res: Response) {
    const profile = await getMyMemberProfile(req.user!.id);
    sendSuccess(res, profile);
  }

  async suspendMember(req: Request, res: Response) {
    const member = await suspendMember(getRouteParam(req, 'id'), req.body, req);
    sendSuccess(res, member, 'Member suspended.');
  }

  async cancelMember(req: Request, res: Response) {
    const member = await cancelMember(getRouteParam(req, 'id'), req.body, req);
    sendSuccess(res, member, 'Member cancelled.');
  }

  async regenerateDocuments(req: Request, res: Response) {
    const member = await regenerateMemberDocuments(getRouteParam(req, 'id'), req);
    sendSuccess(res, member, 'Documents regenerated.');
  }

  async downloadIdCard(req: Request, res: Response) {
    const isAdmin = req.user?.permissions.includes('members.view') ?? false;
    const memberId = req.params.id ? getRouteParam(req, 'id') : undefined;
    const path = await getMemberDocumentPath(
      req.user!.id,
      'member_id_card',
      isAdmin,
      memberId,
    );
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="member-id-card.pdf"');
    createReadStream(path).pipe(res);
  }

  async downloadCertificate(req: Request, res: Response) {
    const isAdmin = req.user?.permissions.includes('members.view') ?? false;
    const memberId = req.params.id ? getRouteParam(req, 'id') : undefined;
    const path = await getMemberDocumentPath(
      req.user!.id,
      'membership_certificate',
      isAdmin,
      memberId,
    );
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="membership-certificate.pdf"');
    createReadStream(path).pipe(res);
  }

  // Renewals
  async myRenewals(req: Request, res: Response) {
    const renewals = await getMyRenewals(req.user!.id);
    sendSuccess(res, renewals);
  }

  async initiateRenewal(req: Request, res: Response) {
    const result = await initiateRenewal(getRouteParam(req, 'id'), req.body, req);
    sendSuccess(res, result, 'Renewal initiated.');
  }

  // Payments
  async verifyPayment(req: Request, res: Response) {
    const data = verifyRazorpayPaymentSchema.parse(req.body);
    const payment = await markPaymentSuccessful(
      data.paymentId,
      data.razorpayPaymentId,
      data.razorpaySignature,
    );

    let result: unknown = { payment: { id: payment._id.toString(), status: payment.status } };

    if (payment.entityType === 'membership_application') {
      result = await completeApplicationPayment(
        payment.entityId.toString(),
        payment._id.toString(),
        req,
      );
    } else if (payment.entityType === 'membership_renewal') {
      const member = await completeRenewalPayment(
        payment.entityId.toString(),
        payment._id.toString(),
        req,
      );
      result = { member };
    }

    sendSuccess(res, result, 'Payment verified successfully.');
  }

  // Public verification
  async verifyMember(req: Request, res: Response) {
    const data = await verifyMemberPublic(getRouteParam(req, 'code'));
    sendSuccess(res, data);
  }

  async verifyCertificate(req: Request, res: Response) {
    const data = await verifyCertificatePublic(getRouteParam(req, 'code'));
    sendSuccess(res, data);
  }
}

export const membershipController = new MembershipController();
