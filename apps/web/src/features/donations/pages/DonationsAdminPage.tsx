import { useState } from 'react';
import {
  Box, Typography, Card, CardContent, Table, TableBody, TableCell, TableHead, TableRow,
  Chip, Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Alert,
} from '@mui/material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchAdminDonations, refundDonation, formatAmount } from '@/services/donations';
import { useAuth } from '@/features/auth/AuthContext';

export function DonationsAdminPage() {
  const { hasPermission } = useAuth();
  const canRefund = hasPermission('donations.refund');
  const queryClient = useQueryClient();
  const [refundId, setRefundId] = useState<string | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');

  const { data: donations, isLoading } = useQuery({
    queryKey: ['admin-donations'],
    queryFn: () => fetchAdminDonations(),
  });

  const refundMutation = useMutation({
    mutationFn: ({ id, amountPaise, reason }: { id: string; amountPaise: number; reason: string }) =>
      refundDonation(id, amountPaise, reason),
    onSuccess: () => {
      setRefundId(null);
      setRefundAmount('');
      setRefundReason('');
      queryClient.invalidateQueries({ queryKey: ['admin-donations'] });
    },
  });

  return (
    <Box>
      <Typography variant="h4" gutterBottom>Donations Management</Typography>
      <Typography color="text.secondary" paragraph>View and manage all donations.</Typography>

      <Card>
        <CardContent>
          {isLoading ? (
            <Typography>Loading...</Typography>
          ) : !donations?.length ? (
            <Alert severity="info">No donations recorded yet.</Alert>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Receipt #</TableCell>
                  <TableCell>Donor</TableCell>
                  <TableCell>Amount</TableCell>
                  <TableCell>Purpose</TableCell>
                  <TableCell>Method</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {donations.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell>{d.receiptNumber ?? d.donationNumber}</TableCell>
                    <TableCell>{d.donorDetails.name}</TableCell>
                    <TableCell>{formatAmount(d.amountPaise)}</TableCell>
                    <TableCell>{d.purpose}</TableCell>
                    <TableCell>{d.paymentMethod}</TableCell>
                    <TableCell><Chip label={d.status} size="small" /></TableCell>
                    <TableCell align="right">
                      {canRefund && d.status === 'successful' && (
                        <Button size="small" color="warning" onClick={() => setRefundId(d.id)}>Refund</Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!refundId} onClose={() => setRefundId(null)}>
        <DialogTitle>Process Refund</DialogTitle>
        <DialogContent>
          <TextField label="Amount (₹)" fullWidth type="number" value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} sx={{ mt: 1, mb: 2 }} />
          <TextField label="Reason" fullWidth multiline rows={2} value={refundReason} onChange={(e) => setRefundReason(e.target.value)} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRefundId(null)}>Cancel</Button>
          <Button
            color="warning"
            onClick={() => refundId && refundMutation.mutate({
              id: refundId,
              amountPaise: Math.round(parseFloat(refundAmount) * 100),
              reason: refundReason,
            })}
            disabled={!refundAmount || refundReason.length < 5}
          >
            Refund
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
