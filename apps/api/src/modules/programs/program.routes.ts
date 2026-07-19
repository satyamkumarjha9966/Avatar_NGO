import { Router } from 'express';
import { programController } from './program.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';

const canViewPrograms = [authenticate, requirePermission('programs.view')] as const;
const canManagePrograms = [authenticate, requirePermission('programs.create')] as const;
const canUpdatePrograms = [authenticate, requirePermission('programs.update')] as const;

const canViewBeneficiaries = [authenticate, requirePermission('beneficiaries.view')] as const;
const canManageBeneficiaries = [authenticate, requirePermission('beneficiaries.create')] as const;
const canUpdateBeneficiaries = [authenticate, requirePermission('beneficiaries.update')] as const;

export const programRoutes = Router();

programRoutes.get('/', ...canViewPrograms, (req, res, next) => programController.list(req, res).catch(next));
programRoutes.post('/', ...canManagePrograms, (req, res, next) => programController.create(req, res).catch(next));
programRoutes.get('/:id', ...canViewPrograms, (req, res, next) => programController.getById(req, res).catch(next));
programRoutes.patch('/:id', ...canUpdatePrograms, (req, res, next) => programController.update(req, res).catch(next));
programRoutes.post('/:id/publish', authenticate, requirePermission('programs.publish'), (req, res, next) => programController.publish(req, res).catch(next));

programRoutes.get('/:id/projects', ...canViewPrograms, (req, res, next) => programController.listProjects(req, res).catch(next));
programRoutes.post('/:id/projects', ...canManagePrograms, (req, res, next) => programController.createProject(req, res).catch(next));
programRoutes.patch('/projects/:projectId', ...canUpdatePrograms, (req, res, next) => programController.updateProject(req, res).catch(next));

programRoutes.get('/:id/activities', ...canViewPrograms, (req, res, next) => programController.listActivities(req, res).catch(next));
programRoutes.post('/:id/activities', ...canManagePrograms, (req, res, next) => programController.createActivity(req, res).catch(next));
programRoutes.patch('/activities/:activityId', ...canUpdatePrograms, (req, res, next) => programController.updateActivity(req, res).catch(next));

export const beneficiaryRoutes = Router();

beneficiaryRoutes.get('/', ...canViewBeneficiaries, (req, res, next) => programController.listBeneficiaries(req, res).catch(next));
beneficiaryRoutes.post('/', ...canManageBeneficiaries, (req, res, next) => programController.createBeneficiary(req, res).catch(next));
beneficiaryRoutes.get('/assistance', ...canViewBeneficiaries, (req, res, next) => programController.listAllAssistance(req, res).catch(next));
beneficiaryRoutes.get('/:id', ...canViewBeneficiaries, (req, res, next) => programController.getBeneficiary(req, res).catch(next));
beneficiaryRoutes.patch('/:id', ...canUpdateBeneficiaries, (req, res, next) => programController.updateBeneficiary(req, res).catch(next));
beneficiaryRoutes.get('/:id/assistance', ...canViewBeneficiaries, (req, res, next) => programController.listAssistance(req, res).catch(next));
beneficiaryRoutes.post('/:id/assistance', ...canManageBeneficiaries, (req, res, next) => programController.createAssistance(req, res).catch(next));

export default programRoutes;
