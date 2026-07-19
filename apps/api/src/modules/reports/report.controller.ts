import type { Request, Response } from 'express';
import {
  getReportsDashboard,
  exportDonationsCsv,
  exportMembersCsv,
  exportExpensesCsv,
  generateReportPdf,
} from './report.service.js';
import { sendSuccess } from '../../shared/response.js';

export class ReportController {
  async dashboard(req: Request, res: Response) {
    const data = await getReportsDashboard(req.query);
    sendSuccess(res, data, 'Reports dashboard retrieved.');
  }

  async exportDonations(req: Request, res: Response) {
    const csv = await exportDonationsCsv(req.query);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="donations-export.csv"');
    res.send(csv);
  }

  async exportMembers(req: Request, res: Response) {
    const csv = await exportMembersCsv(req.query);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="members-export.csv"');
    res.send(csv);
  }

  async exportExpenses(req: Request, res: Response) {
    const csv = await exportExpensesCsv(req.query);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="expenses-export.csv"');
    res.send(csv);
  }

  async exportPdf(req: Request, res: Response) {
    const buffer = await generateReportPdf(req.query);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="reports-summary.pdf"');
    res.send(buffer);
  }
}

export const reportController = new ReportController();
