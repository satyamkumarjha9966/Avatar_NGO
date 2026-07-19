import type { Request, Response } from 'express';
import { getRouteParam } from '../../utils/route-params.js';
import { sendSuccess } from '../../shared/response.js';
import {
  createCampaign, updateCampaign, listCampaigns, getCampaignBySlug,
  publishCampaign, addCampaignUpdate,
} from './campaign.service.js';

export class CampaignController {
  async list(req: Request, res: Response) {
    const result = await listCampaigns(req.query);
    sendSuccess(res, result.items, 'Campaigns retrieved.', 200, result.meta);
  }

  async listPublic(_req: Request, res: Response) {
    const result = await listCampaigns({ page: 1, limit: 20, featured: true }, true);
    sendSuccess(res, result.items);
  }

  async getPublic(req: Request, res: Response) {
    const campaign = await getCampaignBySlug(getRouteParam(req, 'slug'), true);
    sendSuccess(res, campaign);
  }

  async create(req: Request, res: Response) {
    const campaign = await createCampaign(req.body, req);
    sendSuccess(res, campaign, 'Campaign created.', 201);
  }

  async update(req: Request, res: Response) {
    const campaign = await updateCampaign(getRouteParam(req, 'id'), req.body);
    sendSuccess(res, campaign, 'Campaign updated.');
  }

  async publish(req: Request, res: Response) {
    const campaign = await publishCampaign(getRouteParam(req, 'id'));
    sendSuccess(res, campaign, 'Campaign published.');
  }

  async addUpdate(req: Request, res: Response) {
    const update = await addCampaignUpdate(getRouteParam(req, 'id'), req.body);
    sendSuccess(res, update, 'Update added.', 201);
  }
}

export const campaignController = new CampaignController();
