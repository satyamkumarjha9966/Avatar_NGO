import {
  Typography, Card, CardContent, Grid2 as Grid, Skeleton, Alert, Box, Button,
} from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/AuthContext';
import { fetchAdminStats } from '@/services/admin';

export function AdminDashboardPage() {
  const { user, hasPermission } = useAuth();
  const canViewDonations = hasPermission('donations.view');
  const canViewMembers = hasPermission('members.view');
  const canViewMeetings = hasPermission('meetings.view');
  const canViewVolunteers = hasPermission('volunteers.view');
  const canViewFinance = hasPermission('finance.view');
  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: fetchAdminStats,
  });

  const pending = data?.pendingApprovals;

  return (
    <>
      <Typography variant="h4" gutterBottom>
        Admin Dashboard
      </Typography>
      <Typography color="text.secondary" paragraph>
        Welcome, {user?.name}. Review pending items and manage NGO operations.
      </Typography>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          {canViewDonations && (
            <Card>
              <CardContent>
                <Typography variant="h6">Donations</Typography>
                <Typography color="text.secondary">
                  <RouterLink to="/dashboard/donations">Manage Donations</RouterLink>
                </Typography>
              </CardContent>
            </Card>
          )}
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          {canViewMembers && (
            <Card>
              <CardContent>
                <Typography variant="h6">Members</Typography>
                <Typography color="text.secondary">
                  <RouterLink to="/dashboard/members">Manage Applications</RouterLink>
                </Typography>
              </CardContent>
            </Card>
          )}
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          {canViewMeetings && (
            <Card>
              <CardContent>
                <Typography variant="h6">Meetings</Typography>
                <Typography color="text.secondary">
                  <RouterLink to="/dashboard/meetings">Meetings & Governance</RouterLink>
                </Typography>
              </CardContent>
            </Card>
          )}
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>Pending Approvals</Typography>
              {isLoading && <Skeleton width={80} height={40} />}
              {isError && <Alert severity="warning" sx={{ mt: 1 }}>Unable to load counts</Alert>}
              {pending && (
                <>
                  <Typography variant="h3" color="primary" fontWeight={700}>{pending.total}</Typography>
                  <Box component="ul" sx={{ m: 0, pl: 2, mt: 1 }}>
                    {pending.membershipApplications > 0 && (
                      <Typography component="li" variant="body2" color="text.secondary">
                        {pending.membershipApplications} membership {pending.membershipApplications === 1 ? 'application' : 'applications'}
                      </Typography>
                    )}
                    {pending.volunteerApplications > 0 && (
                      <Typography component="li" variant="body2" color="text.secondary">
                        {pending.volunteerApplications} volunteer {pending.volunteerApplications === 1 ? 'application' : 'applications'}
                      </Typography>
                    )}
                    {pending.expenses > 0 && (
                      <Typography component="li" variant="body2" color="text.secondary">
                        {pending.expenses} expense {pending.expenses === 1 ? 'request' : 'requests'}
                      </Typography>
                    )}
                    {pending.campaigns > 0 && (
                      <Typography component="li" variant="body2" color="text.secondary">
                        {pending.campaigns} campaign {pending.campaigns === 1 ? 'approval' : 'approvals'}
                      </Typography>
                    )}
                    {pending.total === 0 && (
                      <Typography component="li" variant="body2" color="text.secondary">No pending items</Typography>
                    )}
                  </Box>
                  {pending.total > 0 && (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 2 }}>
                      {(pending.membershipApplications > 0 && canViewMembers) && (
                        <Button component={RouterLink} to="/dashboard/members" size="small" variant="outlined">Members</Button>
                      )}
                      {(pending.volunteerApplications > 0 && canViewVolunteers) && (
                        <Button component={RouterLink} to="/dashboard/volunteers" size="small" variant="outlined">Volunteers</Button>
                      )}
                      {(pending.expenses > 0 && canViewFinance) && (
                        <Button component={RouterLink} to="/dashboard/finance" size="small" variant="outlined">Finance</Button>
                      )}
                      {pending.campaigns > 0 && (
                        <Button component={RouterLink} to="/campaigns" size="small" variant="outlined">Campaigns</Button>
                      )}
                    </Box>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </>
  );
}
