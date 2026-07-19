import { useState } from 'react';
import {
  Box, Typography, Card, CardContent, Table, TableBody, TableCell, TableHead, TableRow,
  Button, Chip, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Alert, Tabs, Tab,
} from '@mui/material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  fetchAdminApplications,
  reviewVolunteerApplication,
  approveVolunteerApplication,
  rejectVolunteerApplication,
  fetchVolunteers,
  fetchOpportunities,
  assignVolunteer,
} from '@/services/volunteers';
import type { VolunteerApplication, Volunteer, VolunteerOpportunity } from '@avataar/shared-types';
import { useAuth } from '@/features/auth/AuthContext';

const statusColors: Record<string, 'default' | 'warning' | 'success' | 'error' | 'info'> = {
  submitted: 'info',
  under_review: 'warning',
  approved: 'success',
  rejected: 'error',
};

export function VolunteerAdminPage() {
  const { hasPermission } = useAuth();
  const canReview = hasPermission('volunteers.review');
  const canAssign = hasPermission('volunteers.assign');
  const queryClient = useQueryClient();
  const [tab, setTab] = useState(0);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [assignOppId, setAssignOppId] = useState<string | null>(null);
  const [selectedVolunteerId, setSelectedVolunteerId] = useState('');

  const { data: applications, isLoading: loadingApps } = useQuery({
    queryKey: ['admin-volunteer-applications'],
    queryFn: () => fetchAdminApplications(),
  });

  const { data: volunteers } = useQuery({
    queryKey: ['admin-volunteers'],
    queryFn: () => fetchVolunteers(),
  });

  const { data: opportunities } = useQuery({
    queryKey: ['admin-volunteer-opportunities'],
    queryFn: () => fetchOpportunities(),
  });

  const reviewMutation = useMutation({
    mutationFn: reviewVolunteerApplication,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-volunteer-applications'] }),
  });

  const approveMutation = useMutation({
    mutationFn: approveVolunteerApplication,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-volunteer-applications'] });
      queryClient.invalidateQueries({ queryKey: ['admin-volunteers'] });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => rejectVolunteerApplication(id, reason),
    onSuccess: () => {
      setRejectId(null);
      setRejectReason('');
      queryClient.invalidateQueries({ queryKey: ['admin-volunteer-applications'] });
    },
  });

  const assignMutation = useMutation({
    mutationFn: assignVolunteer,
    onSuccess: () => {
      setAssignOppId(null);
      setSelectedVolunteerId('');
      queryClient.invalidateQueries({ queryKey: ['admin-volunteer-opportunities'] });
    },
  });

  return (
    <Box>
      <Typography variant="h4" gutterBottom>Volunteer Administration</Typography>
      <Typography color="text.secondary" paragraph>
        Review applications, manage volunteers, and assign opportunities.
      </Typography>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
        <Tab label="Applications" />
        <Tab label="Volunteers" />
        <Tab label="Opportunities" />
      </Tabs>

      {tab === 0 && (
        <Card>
          <CardContent>
            {loadingApps ? (
              <Typography>Loading...</Typography>
            ) : !applications?.length ? (
              <Alert severity="info">No volunteer applications found.</Alert>
            ) : (
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Application #</TableCell>
                    <TableCell>Name</TableCell>
                    <TableCell>Email</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {applications.map((app: VolunteerApplication) => (
                    <TableRow key={app.id}>
                      <TableCell>{app.applicationNumber}</TableCell>
                      <TableCell>{app.personalInfo.fullName}</TableCell>
                      <TableCell>{app.personalInfo.email}</TableCell>
                      <TableCell>
                        <Chip label={app.status.replace(/_/g, ' ')} color={statusColors[app.status] ?? 'default'} size="small" />
                      </TableCell>
                      <TableCell align="right">
                        {canReview && app.status === 'submitted' && (
                          <Button size="small" onClick={() => reviewMutation.mutate(app.id)} sx={{ mr: 1 }}>
                            Review
                          </Button>
                        )}
                        {canReview && ['under_review', 'submitted'].includes(app.status) && (
                          <>
                            <Button size="small" color="success" onClick={() => approveMutation.mutate(app.id)} sx={{ mr: 1 }}>
                              Approve
                            </Button>
                            <Button size="small" color="error" onClick={() => setRejectId(app.id)}>
                              Reject
                            </Button>
                          </>
                        )}
                        {!canReview && (
                          <Typography variant="body2" color="text.secondary">View only</Typography>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {tab === 1 && (
        <Card>
          <CardContent>
            {!volunteers?.length ? (
              <Alert severity="info">No active volunteers yet.</Alert>
            ) : (
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Volunteer ID</TableCell>
                    <TableCell>Name</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Hours</TableCell>
                    <TableCell>Skills</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {volunteers.map((v: Volunteer) => (
                    <TableRow key={v.id}>
                      <TableCell>{v.volunteerNumber}</TableCell>
                      <TableCell>{v.personalInfo.fullName}</TableCell>
                      <TableCell><Chip label={v.status} size="small" /></TableCell>
                      <TableCell>{v.totalHoursLogged}</TableCell>
                      <TableCell>{v.skills.join(', ')}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {tab === 2 && (
        <Card>
          <CardContent>
            {!opportunities?.length ? (
              <Alert severity="info">No opportunities found.</Alert>
            ) : (
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Title</TableCell>
                    <TableCell>Location</TableCell>
                    <TableCell>Date</TableCell>
                    <TableCell>Slots</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {opportunities.map((opp: VolunteerOpportunity) => (
                    <TableRow key={opp.id}>
                      <TableCell>{opp.title.en}</TableCell>
                      <TableCell>{opp.location}</TableCell>
                      <TableCell>{new Date(opp.startDate).toLocaleDateString()}</TableCell>
                      <TableCell>{opp.assignedCount}/{opp.slots}</TableCell>
                      <TableCell align="right">
                        {canAssign ? (
                          <Button size="small" onClick={() => setAssignOppId(opp.id)} disabled={opp.status === 'full'}>
                            Assign Volunteer
                          </Button>
                        ) : (
                          <Typography variant="body2" color="text.secondary">—</Typography>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      <Dialog open={!!rejectId} onClose={() => setRejectId(null)}>
        <DialogTitle>Reject Application</DialogTitle>
        <DialogContent>
          <TextField label="Reason" fullWidth multiline rows={3} value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} sx={{ mt: 1 }} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejectId(null)}>Cancel</Button>
          <Button color="error" onClick={() => rejectId && rejectMutation.mutate({ id: rejectId, reason: rejectReason })} disabled={rejectReason.length < 5}>
            Reject
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!assignOppId} onClose={() => setAssignOppId(null)}>
        <DialogTitle>Assign Volunteer</DialogTitle>
        <DialogContent>
          <TextField select label="Volunteer" fullWidth value={selectedVolunteerId} onChange={(e) => setSelectedVolunteerId(e.target.value)} sx={{ mt: 1 }} SelectProps={{ native: true }}>
            <option value="">Select volunteer</option>
            {volunteers?.filter((v) => v.status === 'active').map((v) => (
              <option key={v.id} value={v.id}>{v.personalInfo.fullName} ({v.volunteerNumber})</option>
            ))}
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAssignOppId(null)}>Cancel</Button>
          <Button variant="contained" disabled={!selectedVolunteerId || !assignOppId} onClick={() => assignOppId && assignMutation.mutate({ opportunityId: assignOppId, volunteerId: selectedVolunteerId })}>
            Assign
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
