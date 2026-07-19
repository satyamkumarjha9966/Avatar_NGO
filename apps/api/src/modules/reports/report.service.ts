import PDFDocument from 'pdfkit';
import { reportFilterSchema } from '@avataar/shared-validation';
import type {
  ReportsDashboard,
  DonationsReportSummary,
  MembershipReportSummary,
  VolunteerHoursReport,
  ProgramImpactReport,
  CampaignProgressReport,
} from '@avataar/shared-types';
import { DonationModel } from '../donations/donation.model.js';
import { MemberModel } from '../membership/member.model.js';
import { VolunteerModel } from '../volunteers/volunteer.model.js';
import { VolunteerAttendanceModel } from '../volunteers/volunteer-attendance.model.js';
import { ProgramModel } from '../programs/program.model.js';
import { BeneficiaryModel } from '../programs/beneficiary.model.js';
import { CrowdfundingCampaignModel } from '../campaigns/campaign.model.js';
import { ExpenseModel } from '../finance/expense.model.js';
import { getFinanceOverview } from '../finance/finance.service.js';

interface ParsedFilter {
  dateFrom?: Date;
  dateTo?: Date;
  financialYear?: string;
}

function parseFilter(query: unknown): ParsedFilter {
  const { dateFrom, dateTo, financialYear } = reportFilterSchema.parse(query);
  return {
    dateFrom: dateFrom ? new Date(dateFrom) : undefined,
    dateTo: dateTo ? new Date(dateTo) : undefined,
    financialYear,
  };
}

function buildCreatedAtFilter(filter: ParsedFilter): Record<string, unknown> {
  if (!filter.dateFrom && !filter.dateTo) return {};
  const range: Record<string, Date> = {};
  if (filter.dateFrom) range.$gte = filter.dateFrom;
  if (filter.dateTo) range.$lte = filter.dateTo;
  return { createdAt: range };
}

async function getDonationsSummary(filter: ParsedFilter): Promise<DonationsReportSummary> {
  const match: Record<string, unknown> = {
    status: { $in: ['successful', 'partially_refunded'] },
    ...buildCreatedAtFilter(filter),
  };
  if (filter.financialYear) match.financialYear = filter.financialYear;

  const [totals, byPurpose, monthlyTrend] = await Promise.all([
    DonationModel.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalDonations: { $sum: 1 },
          totalAmountPaise: { $sum: '$amountPaise' },
        },
      },
    ]),
    DonationModel.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$purpose',
          count: { $sum: 1 },
          amountPaise: { $sum: '$amountPaise' },
        },
      },
      { $sort: { amountPaise: -1 } },
      { $limit: 10 },
    ]),
    DonationModel.aggregate([
      { $match: match },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          count: { $sum: 1 },
          amountPaise: { $sum: '$amountPaise' },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 12 },
    ]),
  ]);

  const totalDonations = totals[0]?.totalDonations ?? 0;
  const totalAmountPaise = totals[0]?.totalAmountPaise ?? 0;

  return {
    totalDonations,
    totalAmountPaise,
    averageAmountPaise: totalDonations > 0 ? Math.round(totalAmountPaise / totalDonations) : 0,
    byPurpose: byPurpose.map((p: { _id: string; count: number; amountPaise: number }) => ({
      purpose: p._id,
      count: p.count,
      amountPaise: p.amountPaise,
    })),
    monthlyTrend: monthlyTrend.map((m: { _id: string; count: number; amountPaise: number }) => ({
      month: m._id,
      count: m.count,
      amountPaise: m.amountPaise,
    })),
  };
}

async function getMembershipSummary(filter: ParsedFilter): Promise<MembershipReportSummary> {
  const dateFilter = buildCreatedAtFilter(filter);
  const thirtyDaysFromNow = new Date();
  thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

  const [totalMembers, activeMembers, newMembersInPeriod, byPlanType, expiringSoon] = await Promise.all([
    MemberModel.countDocuments({}),
    MemberModel.countDocuments({ status: 'active' }),
    Object.keys(dateFilter).length > 0
      ? MemberModel.countDocuments({ ...dateFilter })
      : MemberModel.countDocuments({ joinedAt: { $gte: new Date(new Date().getFullYear(), 0, 1) } }),
    MemberModel.aggregate([
      { $group: { _id: '$planSnapshot.planType', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    MemberModel.countDocuments({
      status: 'active',
      expiresAt: { $gte: new Date(), $lte: thirtyDaysFromNow },
    }),
  ]);

  return {
    totalMembers,
    activeMembers,
    newMembersInPeriod,
    byPlanType: byPlanType.map((p: { _id: string; count: number }) => ({
      planType: p._id,
      count: p.count,
    })),
    expiringSoon,
  };
}

async function getVolunteerHoursReport(filter: ParsedFilter): Promise<VolunteerHoursReport> {
  const dateFilter = buildCreatedAtFilter(filter);
  const attendanceMatch: Record<string, unknown> = { status: 'present' };
  if (dateFilter.createdAt) attendanceMatch.date = dateFilter.createdAt;

  const [totalVolunteers, activeVolunteers, totalHoursAgg, hoursInPeriodAgg, byMonth] = await Promise.all([
    VolunteerModel.countDocuments({}),
    VolunteerModel.countDocuments({ status: 'active' }),
    VolunteerModel.aggregate([{ $group: { _id: null, total: { $sum: '$totalHoursLogged' } } }]),
    VolunteerAttendanceModel.aggregate([
      { $match: attendanceMatch },
      { $group: { _id: null, total: { $sum: '$hoursLogged' } } },
    ]),
    VolunteerAttendanceModel.aggregate([
      { $match: attendanceMatch },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$date' } },
          hours: { $sum: '$hoursLogged' },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 12 },
    ]),
  ]);

  return {
    totalVolunteers,
    activeVolunteers,
    totalHoursLogged: totalHoursAgg[0]?.total ?? 0,
    hoursInPeriod: hoursInPeriodAgg[0]?.total ?? 0,
    byMonth: byMonth.map((m: { _id: string; hours: number }) => ({
      month: m._id,
      hours: m.hours,
    })),
  };
}

async function getProgramImpactReport(): Promise<ProgramImpactReport> {
  const [totalPrograms, publishedPrograms, totalBeneficiaries, byCategory] = await Promise.all([
    ProgramModel.countDocuments({}),
    ProgramModel.countDocuments({ status: 'published' }),
    BeneficiaryModel.countDocuments({ status: { $in: ['active', 'graduated'] } }),
    ProgramModel.aggregate([
      { $match: { status: 'published' } },
      {
        $group: {
          _id: { $ifNull: ['$category', 'Uncategorized'] },
          programCount: { $sum: 1 },
          beneficiaries: { $sum: '$beneficiaryCount' },
        },
      },
      { $sort: { beneficiaries: -1 } },
    ]),
  ]);

  return {
    totalPrograms,
    publishedPrograms,
    totalBeneficiaries,
    byCategory: byCategory.map((c: { _id: string; programCount: number; beneficiaries: number }) => ({
      category: c._id,
      programCount: c.programCount,
      beneficiaries: c.beneficiaries,
    })),
  };
}

async function getCampaignProgressReport(): Promise<CampaignProgressReport> {
  const campaigns = await CrowdfundingCampaignModel.find({
    status: { $in: ['published', 'paused', 'target_achieved', 'completed'] },
  })
    .sort({ collectedAmountPaise: -1 })
    .limit(10)
    .lean();

  const activeCampaigns = await CrowdfundingCampaignModel.countDocuments({
    status: { $in: ['published', 'paused'] },
  });

  const totals = campaigns.reduce(
    (acc, c) => ({
      target: acc.target + c.targetAmountPaise,
      collected: acc.collected + c.collectedAmountPaise,
    }),
    { target: 0, collected: 0 },
  );

  return {
    totalCampaigns: await CrowdfundingCampaignModel.countDocuments({}),
    activeCampaigns,
    totalTargetAmountPaise: totals.target,
    totalCollectedAmountPaise: totals.collected,
    campaigns: campaigns.map((c) => ({
      id: c._id.toString(),
      name: c.name.en,
      targetAmountPaise: c.targetAmountPaise,
      collectedAmountPaise: c.collectedAmountPaise,
      progressPercent: c.targetAmountPaise > 0
        ? Math.min(100, Math.round((c.collectedAmountPaise / c.targetAmountPaise) * 100))
        : 0,
      status: c.status,
    })),
  };
}

export async function getReportsDashboard(query: unknown): Promise<ReportsDashboard> {
  const filter = parseFilter(query);

  const [donations, membership, volunteers, programs, finance, campaigns] = await Promise.all([
    getDonationsSummary(filter),
    getMembershipSummary(filter),
    getVolunteerHoursReport(filter),
    getProgramImpactReport(),
    getFinanceOverview(),
    getCampaignProgressReport(),
  ]);

  return {
    donations,
    membership,
    volunteers,
    programs,
    finance,
    campaigns,
    generatedAt: new Date().toISOString(),
  };
}

function escapeCsv(value: unknown): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function rowsToCsv(headers: string[], rows: string[][]): string {
  const lines = [headers.map(escapeCsv).join(',')];
  for (const row of rows) {
    lines.push(row.map(escapeCsv).join(','));
  }
  return lines.join('\n');
}

export async function exportDonationsCsv(query: unknown): Promise<string> {
  const filter = parseFilter(query);
  const match: Record<string, unknown> = {
    status: { $in: ['successful', 'partially_refunded'] },
    ...buildCreatedAtFilter(filter),
  };
  if (filter.financialYear) match.financialYear = filter.financialYear;

  const donations = await DonationModel.find(match).sort({ createdAt: -1 }).limit(5000).lean();

  const rows = donations.map((d) => [
    d.receiptNumber ?? d.donationNumber,
    d.isAnonymous ? 'Anonymous' : d.donorDetails.name,
    d.donorDetails.email,
    String(d.amountPaise / 100),
    d.purpose,
    d.paymentMethod,
    d.financialYear ?? '',
    d.createdAt.toISOString(),
  ]);

  return rowsToCsv(
    ['Receipt Number', 'Donor Name', 'Email', 'Amount (INR)', 'Purpose', 'Payment Method', 'Financial Year', 'Date'],
    rows,
  );
}

export async function exportMembersCsv(query: unknown): Promise<string> {
  const filter = parseFilter(query);
  const match = buildCreatedAtFilter(filter);

  const members = await MemberModel.find(match).sort({ joinedAt: -1 }).limit(5000).lean();

  const rows = members.map((m) => [
    m.memberNumber,
    m.personalInfo.fullName,
    m.personalInfo.email ?? '',
    m.personalInfo.mobile ?? '',
    m.planSnapshot.planType,
    m.status,
    m.joinedAt.toISOString(),
    m.expiresAt?.toISOString() ?? '',
  ]);

  return rowsToCsv(
    ['Member Number', 'Name', 'Email', 'Mobile', 'Plan Type', 'Status', 'Joined At', 'Expires At'],
    rows,
  );
}

export async function exportExpensesCsv(query: unknown): Promise<string> {
  const filter = parseFilter(query);
  const match: Record<string, unknown> = {
    ...buildCreatedAtFilter(filter),
  };
  if (filter.financialYear) match.financialYear = filter.financialYear;

  const expenses = await ExpenseModel.find(match).sort({ createdAt: -1 }).limit(5000).lean();

  const rows = expenses.map((e) => [
    e.expenseNumber,
    e.title,
    String(e.amountPaise / 100),
    e.category,
    e.status,
    e.financialYear,
    e.paidAt?.toISOString() ?? '',
    e.createdAt.toISOString(),
  ]);

  return rowsToCsv(
    ['Expense Number', 'Title', 'Amount (INR)', 'Category', 'Status', 'Financial Year', 'Paid At', 'Created At'],
    rows,
  );
}

export async function generateReportPdf(query: unknown): Promise<Buffer> {
  const dashboard = await getReportsDashboard(query);

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(18).font('Helvetica-Bold').text('Avataar NGO — Reports Summary', { align: 'center' });
    doc.fontSize(10).font('Helvetica').text(`Generated: ${new Date(dashboard.generatedAt).toLocaleString('en-IN')}`, { align: 'center' });
    doc.moveDown();

    doc.fontSize(14).font('Helvetica-Bold').text('Donations');
    doc.fontSize(10).font('Helvetica');
    doc.text(`Total Donations: ${dashboard.donations.totalDonations}`);
    doc.text(`Total Amount: ₹${(dashboard.donations.totalAmountPaise / 100).toLocaleString('en-IN')}`);
    doc.moveDown();

    doc.fontSize(14).font('Helvetica-Bold').text('Membership');
    doc.fontSize(10).font('Helvetica');
    doc.text(`Total Members: ${dashboard.membership.totalMembers}`);
    doc.text(`Active Members: ${dashboard.membership.activeMembers}`);
    doc.text(`New in Period: ${dashboard.membership.newMembersInPeriod}`);
    doc.moveDown();

    doc.fontSize(14).font('Helvetica-Bold').text('Volunteers');
    doc.fontSize(10).font('Helvetica');
    doc.text(`Total Volunteers: ${dashboard.volunteers.totalVolunteers}`);
    doc.text(`Hours in Period: ${dashboard.volunteers.hoursInPeriod}`);
    doc.moveDown();

    doc.fontSize(14).font('Helvetica-Bold').text('Programs');
    doc.fontSize(10).font('Helvetica');
    doc.text(`Published Programs: ${dashboard.programs.publishedPrograms}`);
    doc.text(`Total Beneficiaries: ${dashboard.programs.totalBeneficiaries}`);
    doc.moveDown();

    doc.fontSize(14).font('Helvetica-Bold').text('Finance');
    doc.fontSize(10).font('Helvetica');
    doc.text(`Fund Balance: ₹${(dashboard.finance.totalFundBalancePaise / 100).toLocaleString('en-IN')}`);
    doc.text(`Pending Expenses: ${dashboard.finance.pendingExpensesCount}`);
    doc.moveDown();

    doc.fontSize(14).font('Helvetica-Bold').text('Campaigns');
    doc.fontSize(10).font('Helvetica');
    doc.text(`Active Campaigns: ${dashboard.campaigns.activeCampaigns}`);
    doc.text(`Total Collected: ₹${(dashboard.campaigns.totalCollectedAmountPaise / 100).toLocaleString('en-IN')}`);

    doc.end();
  });
}
