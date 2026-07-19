import type { Request, Response } from 'express';
import { getRouteParam } from '../../utils/route-params.js';
import { sendSuccess } from '../../shared/response.js';
import {
  createProgram,
  updateProgram,
  listPrograms,
  getProgramById,
  getProgramBySlug,
  publishProgram,
  createProject as createProjectService,
  updateProject as updateProjectService,
  listProjects as listProjectsService,
  createActivity as createActivityService,
  updateActivity as updateActivityService,
  listActivities as listActivitiesService,
  createBeneficiary as createBeneficiaryService,
  updateBeneficiary as updateBeneficiaryService,
  listBeneficiaries as listBeneficiariesService,
  getBeneficiaryById,
  createAssistanceRecord as createAssistanceRecordService,
  listAssistanceRecords,
} from './program.service.js';

export class ProgramController {
  async list(req: Request, res: Response) {
    const result = await listPrograms(req.query);
    sendSuccess(res, result.items, 'Programs retrieved.', 200, result.meta);
  }

  async listPublic(_req: Request, res: Response) {
    const result = await listPrograms({ page: 1, limit: 50 }, true);
    sendSuccess(res, result.items);
  }

  async getPublic(req: Request, res: Response) {
    const program = await getProgramBySlug(getRouteParam(req, 'slug'), true);
    sendSuccess(res, program);
  }

  async getById(req: Request, res: Response) {
    const program = await getProgramById(getRouteParam(req, 'id'));
    sendSuccess(res, program);
  }

  async create(req: Request, res: Response) {
    const program = await createProgram(req.body, req);
    sendSuccess(res, program, 'Program created.', 201);
  }

  async update(req: Request, res: Response) {
    const program = await updateProgram(getRouteParam(req, 'id'), req.body);
    sendSuccess(res, program, 'Program updated.');
  }

  async publish(req: Request, res: Response) {
    const program = await publishProgram(getRouteParam(req, 'id'));
    sendSuccess(res, program, 'Program published.');
  }

  async listProjects(req: Request, res: Response) {
    const projects = await listProjectsService(getRouteParam(req, 'id'));
    sendSuccess(res, projects);
  }

  async createProject(req: Request, res: Response) {
    const project = await createProjectService({ ...req.body, programId: getRouteParam(req, 'id') });
    sendSuccess(res, project, 'Project created.', 201);
  }

  async updateProject(req: Request, res: Response) {
    const project = await updateProjectService(getRouteParam(req, 'projectId'), req.body);
    sendSuccess(res, project, 'Project updated.');
  }

  async listActivities(req: Request, res: Response) {
    const activities = await listActivitiesService(getRouteParam(req, 'id'));
    sendSuccess(res, activities);
  }

  async createActivity(req: Request, res: Response) {
    const activity = await createActivityService({ ...req.body, programId: getRouteParam(req, 'id') });
    sendSuccess(res, activity, 'Activity created.', 201);
  }

  async updateActivity(req: Request, res: Response) {
    const activity = await updateActivityService(getRouteParam(req, 'activityId'), req.body);
    sendSuccess(res, activity, 'Activity updated.');
  }

  async listBeneficiaries(req: Request, res: Response) {
    const result = await listBeneficiariesService(req.query, req);
    sendSuccess(res, result.items, 'Beneficiaries retrieved.', 200, result.meta);
  }

  async getBeneficiary(req: Request, res: Response) {
    const beneficiary = await getBeneficiaryById(getRouteParam(req, 'id'), req);
    sendSuccess(res, beneficiary);
  }

  async createBeneficiary(req: Request, res: Response) {
    const beneficiary = await createBeneficiaryService(req.body);
    sendSuccess(res, beneficiary, 'Beneficiary created.', 201);
  }

  async updateBeneficiary(req: Request, res: Response) {
    const beneficiary = await updateBeneficiaryService(getRouteParam(req, 'id'), req.body, req);
    sendSuccess(res, beneficiary, 'Beneficiary updated.');
  }

  async listAssistance(req: Request, res: Response) {
    const result = await listAssistanceRecords({ ...req.query, beneficiaryId: getRouteParam(req, 'id') });
    sendSuccess(res, result.items, 'Assistance records retrieved.', 200, result.meta);
  }

  async createAssistance(req: Request, res: Response) {
    const record = await createAssistanceRecordService(
      { ...req.body, beneficiaryId: getRouteParam(req, 'id') },
      req,
    );
    sendSuccess(res, record, 'Assistance record created.', 201);
  }

  async listAllAssistance(req: Request, res: Response) {
    const result = await listAssistanceRecords(req.query);
    sendSuccess(res, result.items, 'Assistance records retrieved.', 200, result.meta);
  }
}

export const programController = new ProgramController();
