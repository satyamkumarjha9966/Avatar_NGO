import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Card, CardContent, Grid2 as Grid, Chip, Button, Alert, CircularProgress, Table, TableHead, TableRow, TableCell, TableBody,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { fetchVolunteerPortal } from '@/services/volunteers';

export function VolunteerPortalPage() {
  const navigate = useNavigate();

  const { data: portal, isLoading } = useQuery({
    queryKey: ['volunteer-portal'],
    queryFn: fetchVolunteerPortal,
  });

  if (isLoading) return <CircularProgress />;

  if (!portal?.volunteer) {
    const pendingApp = portal?.applications?.find((a) =>
      ['submitted', 'under_review'].includes(a.status),
    );

    return (
      <Box>
        <Typography variant="h4" gutterBottom>Volunteer Portal</Typography>
        {pendingApp ? (
          <Alert severity="info" sx={{ mb: 2 }}>
            Your application ({pendingApp.applicationNumber}) is currently <strong>{pendingApp.status.replace(/_/g, ' ')}</strong>.
          </Alert>
        ) : (
          <Alert severity="info" sx={{ mb: 2 }}>
            You are not yet a registered volunteer.{' '}
            <Button onClick={() => navigate('/volunteer')}>Apply Now</Button>
          </Alert>
        )}
      </Box>
    );
  }

  const { volunteer, assignments, attendance } = portal;
  const statusColor = volunteer.status === 'active' ? 'success' : 'default';

  return (
    <Box>
      <Typography variant="h4" gutterBottom>Volunteer Portal</Typography>
      <Typography color="text.secondary" paragraph>
        Welcome, {volunteer.personalInfo.fullName}.
      </Typography>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">Volunteer Profile</Typography>
                <Chip label={volunteer.status} color={statusColor} />
              </Box>
              <Typography><strong>Volunteer ID:</strong> {volunteer.volunteerNumber}</Typography>
              <Typography><strong>Total Hours:</strong> {volunteer.totalHoursLogged}</Typography>
              <Typography><strong>Joined:</strong> {new Date(volunteer.joinedAt).toLocaleDateString()}</Typography>
              <Typography><strong>Skills:</strong> {volunteer.skills.join(', ')}</Typography>
              <Typography><strong>Availability:</strong> {volunteer.availability}</Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>My Assignments</Typography>
              {!assignments?.length ? (
                <Alert severity="info">No assignments yet.</Alert>
              ) : (
                assignments.map((a) => (
                  <Box key={a.id} sx={{ mb: 2, pb: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
                    <Typography fontWeight={600}>{a.opportunity?.title.en ?? 'Opportunity'}</Typography>
                    <Typography variant="body2" color="text.secondary">{a.opportunity?.location}</Typography>
                    <Chip label={a.status} size="small" sx={{ mt: 1 }} />
                  </Box>
                ))
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Recent Attendance</Typography>
              {!attendance?.length ? (
                <Alert severity="info">No attendance records yet.</Alert>
              ) : (
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Date</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Hours</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {attendance.map((record) => (
                      <TableRow key={record.id}>
                        <TableCell>{new Date(record.date).toLocaleDateString()}</TableCell>
                        <TableCell>{record.status}</TableCell>
                        <TableCell>{record.hoursLogged}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Button component={RouterLink} to="/volunteer" sx={{ mt: 3 }}>
        View Open Opportunities
      </Button>
    </Box>
  );
}
