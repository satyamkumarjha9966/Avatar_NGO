import { useState } from 'react';
import {
  Box, Typography, Card, CardContent, Grid, Button, TextField, LinearProgress,
  Alert, Stack, Table, TableBody, TableCell, TableHead, TableRow, Chip,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, Legend,
} from 'recharts';
import {
  fetchReportsDashboard,
  exportDonationsCsv,
  exportMembersCsv,
  exportExpensesCsv,
  exportReportsPdf,
  formatAmount,
} from '@/services/reports';
import type { ReportDateFilter } from '@avataar/shared-types';
import { useAuth } from '@/features/auth/AuthContext';

export function ReportsDashboardPage() {
  const { hasPermission } = useAuth();
  const canExport = hasPermission('reports.export');

  const [filters, setFilters] = useState<ReportDateFilter>({});
  const [appliedFilters, setAppliedFilters] = useState<ReportDateFilter>({});

  const { data: dashboard, isLoading, isError, refetch } = useQuery({
    queryKey: ['reports-dashboard', appliedFilters],
    queryFn: () => fetchReportsDashboard(appliedFilters),
  });

  const donationTrend = (dashboard?.donations.monthlyTrend ?? []).map((m) => ({
    month: m.month,
    amount: m.amountPaise / 100,
    count: m.count,
  }));

  const volunteerHours = (dashboard?.volunteers.byMonth ?? []).map((m) => ({
    month: m.month,
    hours: m.hours,
  }));

  const purposeData = (dashboard?.donations.byPurpose ?? []).map((p) => ({
    purpose: p.purpose.length > 20 ? `${p.purpose.slice(0, 20)}…` : p.purpose,
    amount: p.amountPaise / 100,
  }));

  const handleApplyFilters = () => {
    setAppliedFilters({ ...filters });
  };

  const handleExport = async (type: 'donations' | 'members' | 'expenses' | 'pdf') => {
    const exportFns = {
      donations: exportDonationsCsv,
      members: exportMembersCsv,
      expenses: exportExpensesCsv,
      pdf: exportReportsPdf,
    };
    await exportFns[type](appliedFilters);
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>Reports Dashboard</Typography>
      <Typography color="text.secondary" paragraph>
        Cross-domain analytics and data exports for donations, membership, volunteers, programs, finance, and campaigns.
      </Typography>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="flex-end">
            <TextField
              label="From Date"
              type="date"
              size="small"
              InputLabelProps={{ shrink: true }}
              value={filters.dateFrom?.slice(0, 10) ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, dateFrom: e.target.value ? `${e.target.value}T00:00:00.000Z` : undefined }))}
            />
            <TextField
              label="To Date"
              type="date"
              size="small"
              InputLabelProps={{ shrink: true }}
              value={filters.dateTo?.slice(0, 10) ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, dateTo: e.target.value ? `${e.target.value}T23:59:59.999Z` : undefined }))}
            />
            <TextField
              label="Financial Year"
              size="small"
              placeholder="2025-26"
              value={filters.financialYear ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, financialYear: e.target.value || undefined }))}
            />
            <Button variant="contained" onClick={handleApplyFilters}>Apply Filters</Button>
            <Button variant="outlined" onClick={() => { setFilters({}); setAppliedFilters({}); refetch(); }}>Reset</Button>
          </Stack>
        </CardContent>
      </Card>

      {canExport && (
        <Stack direction="row" spacing={1} sx={{ mb: 3 }} flexWrap="wrap" useFlexGap>
          <Button variant="outlined" size="small" onClick={() => handleExport('donations')}>Export Donations CSV</Button>
          <Button variant="outlined" size="small" onClick={() => handleExport('members')}>Export Members CSV</Button>
          <Button variant="outlined" size="small" onClick={() => handleExport('expenses')}>Export Expenses CSV</Button>
          <Button variant="outlined" size="small" onClick={() => handleExport('pdf')}>Export PDF Summary</Button>
        </Stack>
      )}

      {isLoading && <LinearProgress />}
      {isError && <Alert severity="error" sx={{ mb: 2 }}>Failed to load reports dashboard.</Alert>}

      {dashboard && (
        <>
          <Grid container spacing={3} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6} md={4}>
              <Card><CardContent>
                <Typography color="text.secondary" variant="body2">Total Donations</Typography>
                <Typography variant="h5">{dashboard.donations.totalDonations}</Typography>
                <Typography variant="body2">{formatAmount(dashboard.donations.totalAmountPaise)}</Typography>
              </CardContent></Card>
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <Card><CardContent>
                <Typography color="text.secondary" variant="body2">Active Members</Typography>
                <Typography variant="h5">{dashboard.membership.activeMembers}</Typography>
                <Typography variant="body2">of {dashboard.membership.totalMembers} total</Typography>
              </CardContent></Card>
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <Card><CardContent>
                <Typography color="text.secondary" variant="body2">Volunteer Hours (Period)</Typography>
                <Typography variant="h5">{dashboard.volunteers.hoursInPeriod}</Typography>
                <Typography variant="body2">{dashboard.volunteers.activeVolunteers} active volunteers</Typography>
              </CardContent></Card>
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <Card><CardContent>
                <Typography color="text.secondary" variant="body2">Program Beneficiaries</Typography>
                <Typography variant="h5">{dashboard.programs.totalBeneficiaries}</Typography>
                <Typography variant="body2">{dashboard.programs.publishedPrograms} published programs</Typography>
              </CardContent></Card>
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <Card><CardContent>
                <Typography color="text.secondary" variant="body2">Fund Balance</Typography>
                <Typography variant="h5">{formatAmount(dashboard.finance.totalFundBalancePaise)}</Typography>
                <Typography variant="body2">{dashboard.finance.pendingExpensesCount} pending expenses</Typography>
              </CardContent></Card>
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <Card><CardContent>
                <Typography color="text.secondary" variant="body2">Campaign Progress</Typography>
                <Typography variant="h5">{formatAmount(dashboard.campaigns.totalCollectedAmountPaise)}</Typography>
                <Typography variant="body2">{dashboard.campaigns.activeCampaigns} active campaigns</Typography>
              </CardContent></Card>
            </Grid>
          </Grid>

          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Card><CardContent>
                <Typography variant="h6" gutterBottom>Donation Trend</Typography>
                {donationTrend.length === 0 ? (
                  <Alert severity="info">No donation data for the selected period.</Alert>
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <LineChart data={donationTrend}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip formatter={(v: number) => `₹${v.toLocaleString('en-IN')}`} />
                      <Legend />
                      <Line type="monotone" dataKey="amount" name="Amount (₹)" stroke="#1976d2" />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </CardContent></Card>
            </Grid>
            <Grid item xs={12} md={6}>
              <Card><CardContent>
                <Typography variant="h6" gutterBottom>Volunteer Hours by Month</Typography>
                {volunteerHours.length === 0 ? (
                  <Alert severity="info">No volunteer hours logged for the selected period.</Alert>
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={volunteerHours}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="hours" name="Hours" fill="#2e7d32" />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent></Card>
            </Grid>
            <Grid item xs={12} md={6}>
              <Card><CardContent>
                <Typography variant="h6" gutterBottom>Donations by Purpose</Typography>
                {purposeData.length === 0 ? (
                  <Alert severity="info">No purpose breakdown available.</Alert>
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={purposeData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis type="category" dataKey="purpose" width={120} />
                      <Tooltip formatter={(v: number) => `₹${v.toLocaleString('en-IN')}`} />
                      <Bar dataKey="amount" name="Amount (₹)" fill="#ed6c02" />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent></Card>
            </Grid>
            <Grid item xs={12} md={6}>
              <Card><CardContent>
                <Typography variant="h6" gutterBottom>Campaign Progress</Typography>
                {dashboard.campaigns.campaigns.length === 0 ? (
                  <Alert severity="info">No active campaigns.</Alert>
                ) : (
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Campaign</TableCell>
                        <TableCell align="right">Collected</TableCell>
                        <TableCell align="right">Progress</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {dashboard.campaigns.campaigns.map((c) => (
                        <TableRow key={c.id}>
                          <TableCell>{c.name}</TableCell>
                          <TableCell align="right">{formatAmount(c.collectedAmountPaise)}</TableCell>
                          <TableCell align="right">
                            <Chip label={`${c.progressPercent}%`} size="small" color={c.progressPercent >= 100 ? 'success' : 'default'} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent></Card>
            </Grid>
          </Grid>

          <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: 'block' }}>
            Generated at {new Date(dashboard.generatedAt).toLocaleString('en-IN')}
          </Typography>
        </>
      )}
    </Box>
  );
}
