import { useState } from 'react';
import {
  Box, Typography, Card, CardContent, Table, TableBody, TableCell, TableHead, TableRow,
  Button, Chip, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Alert,
} from '@mui/material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  fetchAdminApplications,
  reviewApplication,
  approveApplication,
  rejectApplication,
} from '@/services/membership';
import type { MembershipApplication } from '@avataar/shared-types';
import { useAuth } from '@/features/auth/AuthContext';

const statusColors: Record<string, 'default' | 'warning' | 'success' | 'error' | 'info'> = {
  draft: 'default',
  submitted: 'info',
  under_review: 'warning',
  payment_pending: 'warning',
  approved: 'success',
  rejected: 'error',
  additional_information_required: 'warning',
};

export function MemberAdminPage() {
  const { hasPermission } = useAuth();
  const canReview = hasPermission('members.review');
  const canApprove = hasPermission('members.approve');
  const canReject = hasPermission('members.reject');
  const queryClient = useQueryClient();
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const { data: applications, isLoading } = useQuery({
    queryKey: ['admin-applications'],
    queryFn: () => fetchAdminApplications(),
  });

  const reviewMutation = useMutation({
    mutationFn: reviewApplication,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-applications'] }),
  });

  const approveMutation = useMutation({
    mutationFn: approveApplication,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-applications'] }),
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => rejectApplication(id, reason),
    onSuccess: () => {
      setRejectId(null);
      setRejectReason('');
      queryClient.invalidateQueries({ queryKey: ['admin-applications'] });
    },
  });

  function handleReview(app: MembershipApplication) {
    if (app.status === 'submitted') {
      reviewMutation.mutate(app.id);
    }
  }

  function handleApprove(app: MembershipApplication) {
    approveMutation.mutate(app.id);
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom>Membership Administration</Typography>
      <Typography color="text.secondary" paragraph>
        Review and manage membership applications.
      </Typography>

      <Card>
        <CardContent>
          {isLoading ? (
            <Typography>Loading applications...</Typography>
          ) : !applications?.length ? (
            <Alert severity="info">No membership applications found.</Alert>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Application #</TableCell>
                  <TableCell>Name</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Submitted</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {applications.map((app) => (
                  <TableRow key={app.id}>
                    <TableCell>{app.applicationNumber}</TableCell>
                    <TableCell>{app.personalInfo.fullName}</TableCell>
                    <TableCell>{app.personalInfo.email}</TableCell>
                    <TableCell>
                      <Chip label={app.status.replace(/_/g, ' ')} color={statusColors[app.status] ?? 'default'} size="small" />
                    </TableCell>
                    <TableCell>{app.submittedAt ? new Date(app.submittedAt).toLocaleDateString() : '—'}</TableCell>
                    <TableCell align="right">
                      {canReview && app.status === 'submitted' && (
                        <Button size="small" onClick={() => handleReview(app)} disabled={reviewMutation.isPending} sx={{ mr: 1 }}>
                          Start Review
                        </Button>
                      )}
                      {canApprove && ['under_review', 'submitted'].includes(app.status) && (
                        <Button size="small" color="success" onClick={() => handleApprove(app)} disabled={approveMutation.isPending} sx={{ mr: 1 }}>
                          Approve
                        </Button>
                      )}
                      {canReject && !['approved', 'rejected', 'cancelled'].includes(app.status) && (
                        <Button size="small" color="error" onClick={() => setRejectId(app.id)}>
                          Reject
                        </Button>
                      )}
                      {!canReview && !canApprove && !canReject && (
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

      <Dialog open={!!rejectId} onClose={() => setRejectId(null)}>
        <DialogTitle>Reject Application</DialogTitle>
        <DialogContent>
          <TextField
            label="Rejection Reason"
            fullWidth
            multiline
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            sx={{ mt: 1, minWidth: 400 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejectId(null)}>Cancel</Button>
          <Button
            color="error"
            onClick={() => rejectId && rejectMutation.mutate({ id: rejectId, reason: rejectReason })}
            disabled={rejectReason.length < 5 || rejectMutation.isPending}
          >
            Reject
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
