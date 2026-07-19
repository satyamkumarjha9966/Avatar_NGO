import type { Request, Response } from 'express';
import { sendSuccess } from '../../shared/response.js';
import { getRouteParam } from '../../utils/route-params.js';
import {
  listApplications,
  getMyApplications,
  getApplicationById,
  submitApplication,
  startApplicationReview,
  approveApplication,
  rejectApplication,
  addApplicationNote,
  listVolunteers,
  getVolunteerById,
  getMyVolunteerProfile,
  logHours,
  listPublicOpportunities,
  listOpportunities,
  getOpportunityById,
  createOpportunity,
  updateOpportunity,
  listAssignments,
  assignVolunteer,
  recordAttendance,
} from './volunteer.service.js';

export class VolunteerController {
  async listApplications(req: Request, res: Response) {
    const result = await listApplications(req.query);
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

  async submitApplication(req: Request, res: Response) {
    const app = await submitApplication(req.body, req);
    sendSuccess(res, app, 'Volunteer application submitted.', 201);
  }

  async startReview(req: Request, res: Response) {
    const app = await startApplicationReview(getRouteParam(req, 'id'), req);
    sendSuccess(res, app, 'Review started.');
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
    const app = await addApplicationNote(getRouteParam(req, 'id'), req.body, req);
    sendSuccess(res, app, 'Note added.');
  }

  async listVolunteers(req: Request, res: Response) {
    const result = await listVolunteers(req.query);
    sendSuccess(res, result.items, 'Volunteers retrieved.', 200, result.meta);
  }

  async getVolunteer(req: Request, res: Response) {
    const volunteer = await getVolunteerById(getRouteParam(req, 'id'));
    sendSuccess(res, volunteer);
  }

  async myProfile(req: Request, res: Response) {
    const profile = await getMyVolunteerProfile(req.user!.id);
    sendSuccess(res, profile);
  }

  async logHours(req: Request, res: Response) {
    const volunteer = await logHours(req.body, req);
    sendSuccess(res, volunteer, 'Hours logged.');
  }

  async listPublicOpportunities(_req: Request, res: Response) {
    const opportunities = await listPublicOpportunities();
    sendSuccess(res, opportunities);
  }

  async listOpportunities(req: Request, res: Response) {
    const result = await listOpportunities(req.query);
    sendSuccess(res, result.items, 'Opportunities retrieved.', 200, result.meta);
  }

  async getOpportunity(req: Request, res: Response) {
    const opportunity = await getOpportunityById(getRouteParam(req, 'id'));
    sendSuccess(res, opportunity);
  }

  async createOpportunity(req: Request, res: Response) {
    const opportunity = await createOpportunity(req.body, req);
    sendSuccess(res, opportunity, 'Opportunity created.', 201);
  }

  async updateOpportunity(req: Request, res: Response) {
    const opportunity = await updateOpportunity(getRouteParam(req, 'id'), req.body, req);
    sendSuccess(res, opportunity, 'Opportunity updated.');
  }

  async listAssignments(req: Request, res: Response) {
    const result = await listAssignments(req.query);
    sendSuccess(res, result.items, 'Assignments retrieved.', 200, result.meta);
  }

  async assignVolunteer(req: Request, res: Response) {
    const assignment = await assignVolunteer(req.body, req);
    sendSuccess(res, assignment, 'Volunteer assigned.', 201);
  }

  async recordAttendance(req: Request, res: Response) {
    const attendance = await recordAttendance(req.body, req);
    sendSuccess(res, attendance, 'Attendance recorded.');
  }
}

export const volunteerController = new VolunteerController();
