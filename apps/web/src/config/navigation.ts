import type { AuthUser } from '@avataar/shared-types';

export interface NavItem {
  label: string;
  labelKey?: string;
  path: string;
  roles?: string[];
  permissions?: string[];
}

export interface NavGroup {
  label: string;
  labelKey?: string;
  items: NavItem[];
}

export const PUBLIC_TOP_LINKS: NavItem[] = [
  { label: 'Home', labelKey: 'nav.home', path: '/' },
];

export const PUBLIC_NAV_GROUPS: NavGroup[] = [
  {
    label: 'About',
    labelKey: 'nav.groups.about',
    items: [
      { label: 'About Us', labelKey: 'nav.about', path: '/about' },
      { label: 'Our Story', labelKey: 'nav.ourStory', path: '/our-story' },
      { label: 'Mission & Vision', labelKey: 'nav.mission', path: '/mission' },
      { label: 'Management Team', labelKey: 'nav.managementTeam', path: '/management-team' },
      { label: 'Board Members', labelKey: 'nav.boardMembers', path: '/board-members' },
    ],
  },
  {
    label: 'Programs',
    labelKey: 'nav.groups.programs',
    items: [
      { label: 'Programs', labelKey: 'nav.programs', path: '/programs' },
      { label: 'Projects', labelKey: 'nav.projects', path: '/projects' },
      { label: 'Impact', labelKey: 'nav.impact', path: '/impact' },
      { label: 'Success Stories', labelKey: 'nav.successStories', path: '/success-stories' },
      { label: 'Events', labelKey: 'nav.events', path: '/events' },
    ],
  },
  {
    label: 'Get Involved',
    labelKey: 'nav.groups.getInvolved',
    items: [
      { label: 'Donate', labelKey: 'nav.donate', path: '/donate' },
      { label: 'Become a Member', labelKey: 'nav.membership', path: '/become-a-member' },
      { label: 'Volunteer', labelKey: 'nav.volunteer', path: '/volunteer' },
      { label: 'Partner With Us', labelKey: 'nav.partner', path: '/partner-with-us' },
      { label: 'Campaigns', labelKey: 'nav.campaigns', path: '/campaigns' },
    ],
  },
  {
    label: 'Resources',
    labelKey: 'nav.groups.resources',
    items: [
      { label: 'Blog', labelKey: 'nav.blog', path: '/blog' },
      { label: 'News', labelKey: 'nav.news', path: '/news' },
      { label: 'Gallery', labelKey: 'nav.gallery', path: '/gallery' },
      { label: 'Videos', labelKey: 'nav.videos', path: '/videos' },
      { label: 'FAQs', labelKey: 'nav.faqs', path: '/faqs' },
      { label: 'Contact', labelKey: 'nav.contact', path: '/contact' },
    ],
  },
  {
    label: 'Transparency',
    labelKey: 'nav.groups.transparency',
    items: [
      { label: 'Annual Reports', labelKey: 'nav.annualReports', path: '/annual-reports' },
      { label: 'Audit Reports', labelKey: 'nav.auditReports', path: '/audit-reports' },
      { label: 'Financial Transparency', labelKey: 'nav.financialTransparency', path: '/financial-transparency' },
      { label: 'Policies', labelKey: 'nav.policies', path: '/policies' },
      { label: 'Verify', labelKey: 'nav.verify', path: '/verify' },
      { label: 'Donation Verification', labelKey: 'nav.verifyDonation', path: '/verify/donation' },
      { label: 'Member ID Verification', labelKey: 'nav.verifyMember', path: '/verify/member' },
      { label: 'Certificate Verification', labelKey: 'nav.verifyCertificate', path: '/verify/certificate' },
      { label: 'Privacy Policy', labelKey: 'footer.privacy', path: '/privacy-policy' },
      { label: 'Terms & Conditions', labelKey: 'footer.terms', path: '/terms' },
      { label: 'Refund Policy', labelKey: 'nav.refundPolicy', path: '/refund-policy' },
    ],
  },
];

export const DASHBOARD_NAV_ITEMS: NavItem[] = [
  { label: 'Admin', labelKey: 'nav.dashboardNav.admin', path: '/dashboard/admin', roles: ['super_admin', 'ngo_admin'] },
  { label: 'CMS', labelKey: 'nav.dashboardNav.cms', path: '/dashboard/cms', permissions: ['cms.view'] },
  { label: 'Programs', labelKey: 'nav.dashboardNav.programs', path: '/dashboard/programs', permissions: ['programs.view'] },
  { label: 'Members', labelKey: 'nav.dashboardNav.members', path: '/dashboard/members', permissions: ['members.view'] },
  { label: 'Volunteers', labelKey: 'nav.dashboardNav.volunteers', path: '/dashboard/volunteers', permissions: ['volunteers.view'] },
  { label: 'Donations', labelKey: 'nav.dashboardNav.donations', path: '/dashboard/donations', permissions: ['donations.view'] },
  { label: 'Finance', labelKey: 'nav.dashboardNav.finance', path: '/dashboard/finance', permissions: ['finance.view'] },
  { label: 'Reports', labelKey: 'nav.dashboardNav.reports', path: '/dashboard/reports', permissions: ['reports.view'] },
  { label: 'Audit', labelKey: 'nav.dashboardNav.audit', path: '/dashboard/audit', permissions: ['audit.view'] },
  { label: 'Meetings', labelKey: 'nav.dashboardNav.meetings', path: '/dashboard/meetings', permissions: ['meetings.view'] },
  { label: 'My Membership', labelKey: 'nav.dashboardNav.memberPortal', path: '/dashboard/member', roles: ['member'] },
  { label: 'My Donations', labelKey: 'nav.dashboardNav.donorPortal', path: '/dashboard/donor', roles: ['donor'] },
  { label: 'My Volunteering', labelKey: 'nav.dashboardNav.volunteerPortal', path: '/dashboard/volunteer', roles: ['volunteer'] },
];

export const ACCOUNT_NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', labelKey: 'nav.dashboard', path: '/dashboard' },
  { label: 'Change Password', labelKey: 'nav.changePassword', path: '/change-password' },
];

type AccessChecker = {
  user: AuthUser | null;
  hasPermission: (permission: string) => boolean;
  hasAnyRole: (...roles: string[]) => boolean;
};

export function canAccessNavItem(
  item: NavItem,
  { user, hasPermission, hasAnyRole }: AccessChecker,
): boolean {
  if (item.roles?.length || item.permissions?.length) {
    if (!user) return false;
    const roleOk = !item.roles?.length || hasAnyRole(...item.roles);
    const permOk = !item.permissions?.length || item.permissions.some((p) => hasPermission(p));
    return roleOk && permOk;
  }
  return true;
}

export function filterNavItems(items: NavItem[], checker: AccessChecker): NavItem[] {
  return items.filter((item) => canAccessNavItem(item, checker));
}

export function getVisibleDashboardNav(checker: AccessChecker): NavItem[] {
  return filterNavItems(DASHBOARD_NAV_ITEMS, checker);
}

export function getDefaultDashboardPath(checker: AccessChecker): string {
  const items = getVisibleDashboardNav(checker);
  return items[0]?.path ?? '/';
}
