export const APP_NAME = 'Avataar';
export const APP_TAGLINE = 'Transforming Lives, Building Futures';
export const DEFAULT_CURRENCY = 'INR';
export const DEFAULT_TIMEZONE = 'Asia/Kolkata';
export const DEFAULT_LANGUAGE = 'en';
export const SUPPORTED_LANGUAGES = ['en', 'hi'] as const;
export const API_PREFIX = '/api/v1';
export const FINANCIAL_YEAR_START_MONTH = 4;

export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const PERMISSIONS = [
  'users.view',
  'users.create',
  'users.update',
  'users.deactivate',
  'roles.view',
  'roles.manage',
  'members.view',
  'members.review',
  'members.approve',
  'members.reject',
  'members.renew',
  'members.export',
  'volunteers.view',
  'volunteers.review',
  'volunteers.assign',
  'beneficiaries.view',
  'beneficiaries.create',
  'beneficiaries.update',
  'beneficiaries.view_sensitive',
  'programs.view',
  'programs.create',
  'programs.update',
  'programs.publish',
  'donations.view',
  'donations.create_offline',
  'donations.verify',
  'donations.refund',
  'donations.export',
  'finance.view',
  'expenses.create',
  'expenses.approve',
  'budgets.manage',
  'reconciliation.manage',
  'cms.view',
  'cms.create',
  'cms.publish',
  'reports.view',
  'reports.export',
  'audit.view',
  'settings.manage',
  'meetings.view',
  'meetings.create',
  'meetings.update',
  'meetings.manage_documents',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const ROLES = [
  'super_admin',
  'ngo_admin',
  'finance_manager',
  'program_manager',
  'volunteer_coordinator',
  'content_manager',
  'auditor',
  'staff',
  'member',
  'volunteer',
  'donor',
  'beneficiary',
] as const;

export type RoleName = (typeof ROLES)[number];

export const ROLE_PERMISSIONS: Record<RoleName, readonly Permission[]> = {
  super_admin: PERMISSIONS,
  ngo_admin: PERMISSIONS.filter((p) => p !== 'audit.view'),
  finance_manager: [
    'donations.view',
    'donations.create_offline',
    'donations.verify',
    'donations.refund',
    'donations.export',
    'finance.view',
    'expenses.create',
    'expenses.approve',
    'budgets.manage',
    'reconciliation.manage',
    'reports.view',
    'reports.export',
    'members.view',
    'members.export',
  ],
  program_manager: [
    'programs.view',
    'programs.create',
    'programs.update',
    'programs.publish',
    'beneficiaries.view',
    'beneficiaries.create',
    'beneficiaries.update',
    'volunteers.view',
    'volunteers.assign',
    'reports.view',
    'reports.export',
  ],
  volunteer_coordinator: [
    'volunteers.view',
    'volunteers.review',
    'volunteers.assign',
    'programs.view',
    'reports.view',
  ],
  content_manager: ['cms.view', 'cms.create', 'cms.publish', 'reports.view'],
  auditor: ['audit.view', 'reports.view', 'reports.export', 'finance.view', 'donations.view', 'meetings.view'],
  staff: ['members.view', 'members.review', 'volunteers.view', 'beneficiaries.view', 'programs.view', 'donations.view'],
  member: [],
  volunteer: [],
  donor: [],
  beneficiary: [],
};
