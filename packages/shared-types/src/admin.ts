export interface AdminPendingApprovals {
  total: number;
  membershipApplications: number;
  volunteerApplications: number;
  expenses: number;
  campaigns: number;
}

export interface AdminDashboardStats {
  pendingApprovals: AdminPendingApprovals;
  generatedAt: string;
}
