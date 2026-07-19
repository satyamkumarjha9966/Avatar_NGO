import type { Request, Response } from 'express';
import { createReadStream } from 'node:fs';
import { getRouteParam } from '../../utils/route-params.js';
import { sendSuccess } from '../../shared/response.js';
import {
  createDonation,
  createDonationPaymentOrder,
  createOfflineDonation,
  listDonations,
  getDonationById,
  getMyDonations,
  refundDonation,
  completeDonationPayment,
  verifyDonationPublic,
  getDonationReceiptPath,
} from './donation.service.js';

export class DonationController {
  async create(req: Request, res: Response) {
    const donation = await createDonation(req.body, req);
    sendSuccess(res, donation, 'Donation created.', 201);
  }

  async createPaymentOrder(req: Request, res: Response) {
    const result = await createDonationPaymentOrder(getRouteParam(req, 'id'), req);
    sendSuccess(res, result, 'Payment order created.');
  }

  async createOffline(req: Request, res: Response) {
    const donation = await createOfflineDonation(req.body, req);
    sendSuccess(res, donation, 'Offline donation recorded.', 201);
  }

  async list(req: Request, res: Response) {
    const result = await listDonations(req.query);
    sendSuccess(res, result.items, 'Donations retrieved.', 200, result.meta);
  }

  async getById(req: Request, res: Response) {
    const donation = await getDonationById(getRouteParam(req, 'id'));
    sendSuccess(res, donation);
  }

  async myDonations(req: Request, res: Response) {
    const data = await getMyDonations(req.user!.id);
    sendSuccess(res, data);
  }

  async refund(req: Request, res: Response) {
    const result = await refundDonation(getRouteParam(req, 'id'), req.body, req);
    sendSuccess(res, result, 'Refund processed.');
  }

  async downloadReceipt(req: Request, res: Response) {
    const isAdmin = req.user?.permissions.includes('donations.view') ?? false;
    const path = await getDonationReceiptPath(getRouteParam(req, 'id'), req.user?.id, isAdmin);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="donation-receipt.pdf"');
    createReadStream(path).pipe(res);
  }

  async verifyPublic(req: Request, res: Response) {
    const data = await verifyDonationPublic(getRouteParam(req, 'receiptNumber'));
    sendSuccess(res, data);
  }
}

export const donationController = new DonationController();
