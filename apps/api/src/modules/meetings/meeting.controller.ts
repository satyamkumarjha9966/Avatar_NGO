import type { Request, Response } from 'express';
import { getRouteParam } from '../../utils/route-params.js';
import { sendSuccess } from '../../shared/response.js';
import {
  listMeetings,
  getMeetingById,
  createMeeting,
  updateMeeting,
  listAgendaItems,
  createAgendaItem,
  updateAgendaItem,
  listMinutes,
  createMinute,
  updateMinute,
  listDecisions,
  createDecision,
  updateDecision,
  listActionItems,
  createActionItem,
  updateActionItem,
  listGovernanceDocuments,
  createGovernanceDocument,
  updateGovernanceDocument,
} from './meeting.service.js';

export class MeetingController {
  async list(req: Request, res: Response) {
    const result = await listMeetings(req.query, req);
    sendSuccess(res, result.items, 'Meetings retrieved.', 200, result.meta);
  }

  async getById(req: Request, res: Response) {
    const meeting = await getMeetingById(getRouteParam(req, 'id'), req);
    sendSuccess(res, meeting, 'Meeting retrieved.');
  }

  async create(req: Request, res: Response) {
    const meeting = await createMeeting(req.body, req);
    sendSuccess(res, meeting, 'Meeting created.', 201);
  }

  async update(req: Request, res: Response) {
    const meeting = await updateMeeting(getRouteParam(req, 'id'), req.body, req);
    sendSuccess(res, meeting, 'Meeting updated.');
  }

  async listAgenda(req: Request, res: Response) {
    const items = await listAgendaItems(getRouteParam(req, 'id'), req);
    sendSuccess(res, items, 'Agenda items retrieved.');
  }

  async createAgenda(req: Request, res: Response) {
    const item = await createAgendaItem(getRouteParam(req, 'id'), req.body, req);
    sendSuccess(res, item, 'Agenda item created.', 201);
  }

  async updateAgenda(req: Request, res: Response) {
    const item = await updateAgendaItem(getRouteParam(req, 'agendaId'), req.body, req);
    sendSuccess(res, item, 'Agenda item updated.');
  }

  async listMinutes(req: Request, res: Response) {
    const items = await listMinutes(getRouteParam(req, 'id'), req);
    sendSuccess(res, items, 'Meeting minutes retrieved.');
  }

  async createMinute(req: Request, res: Response) {
    const item = await createMinute(getRouteParam(req, 'id'), req.body, req);
    sendSuccess(res, item, 'Meeting minutes created.', 201);
  }

  async updateMinute(req: Request, res: Response) {
    const item = await updateMinute(getRouteParam(req, 'minuteId'), req.body, req);
    sendSuccess(res, item, 'Meeting minutes updated.');
  }

  async listDecisions(req: Request, res: Response) {
    const items = await listDecisions(getRouteParam(req, 'id'), req);
    sendSuccess(res, items, 'Decisions retrieved.');
  }

  async createDecision(req: Request, res: Response) {
    const item = await createDecision(getRouteParam(req, 'id'), req.body, req);
    sendSuccess(res, item, 'Decision recorded.', 201);
  }

  async updateDecision(req: Request, res: Response) {
    const item = await updateDecision(getRouteParam(req, 'decisionId'), req.body, req);
    sendSuccess(res, item, 'Decision updated.');
  }

  async listActionItems(req: Request, res: Response) {
    const items = await listActionItems(getRouteParam(req, 'id'), req);
    sendSuccess(res, items, 'Action items retrieved.');
  }

  async createActionItem(req: Request, res: Response) {
    const item = await createActionItem(getRouteParam(req, 'id'), req.body, req);
    sendSuccess(res, item, 'Action item created.', 201);
  }

  async updateActionItem(req: Request, res: Response) {
    const item = await updateActionItem(getRouteParam(req, 'itemId'), req.body, req);
    sendSuccess(res, item, 'Action item updated.');
  }

  async listDocuments(req: Request, res: Response) {
    const result = await listGovernanceDocuments(req.query, req);
    sendSuccess(res, result.items, 'Governance documents retrieved.', 200, result.meta);
  }

  async createDocument(req: Request, res: Response) {
    const doc = await createGovernanceDocument(req.body, req);
    sendSuccess(res, doc, 'Governance document created.', 201);
  }

  async updateDocument(req: Request, res: Response) {
    const doc = await updateGovernanceDocument(getRouteParam(req, 'id'), req.body, req);
    sendSuccess(res, doc, 'Governance document updated.');
  }
}

export const meetingController = new MeetingController();
