import type { Request, Response } from 'express';
import { updateOrganizationSettingsSchema } from '@avataar/shared-validation';
import { getOrganizationSettings, updateOrganizationSettings } from './settings.service.js';
import { sendSuccess } from '../../shared/response.js';
import { toDto } from '../../shared/mappers.js';

export class SettingsController {
  async get(_req: Request, res: Response) {
    const settings = await getOrganizationSettings();
    sendSuccess(res, toDto(settings));
  }

  async update(req: Request, res: Response) {
    const input = updateOrganizationSettingsSchema.parse(req.body);
    const settings = await updateOrganizationSettings(input, req);
    sendSuccess(res, toDto(settings), 'Settings updated successfully.');
  }
}

export const settingsController = new SettingsController();
