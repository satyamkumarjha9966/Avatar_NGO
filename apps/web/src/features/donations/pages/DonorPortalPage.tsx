import {
  Box, Typography, Card, CardContent, Grid2 as Grid, Table, TableBody, TableCell, TableHead, TableRow,
  Button, Chip, CircularProgress,
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import { useQuery } from '@tanstack/react-query';
import { fetchDonorPortal, formatAmount } from '@/services/donations';
import { apiClient } from '@/services/api';
import { useAuth } from '@/features/auth/AuthContext';
import { useNavigate } from 'react-router-dom';

async function downloadReceipt(donationId: string) {
  const response = await apiClient.get(`/donations/${donationId}/receipt`, { responseType: 'blob' });
  const blob = new Blob([response.data], { type: 'application/pdf' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'donation-receipt.pdf';
  link.click();
}

export function DonorPortalPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ['donor-portal'],
    queryFn: fetchDonorPortal,
  });

  if (isLoading) return <CircularProgress />;

  return (
    <Box>
      <Typography variant="h4" gutterBottom>Donor Portal</Typography>
      <Typography color="text.secondary" paragraph>Welcome, {user?.name}.</Typography>

      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary">Total Donated</Typography>
              <Typography variant="h5">{formatAmount(data?.totalDonatedPaise ?? 0)}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary">Donations</Typography>
              <Typography variant="h5">{data?.profile.donationCount ?? 0}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card>
            <CardContent>
              <Button variant="contained" fullWidth onClick={() => navigate('/donate')}>
                Donate Again
              </Button>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>Donation History</Typography>
          {!data?.donations.length ? (
            <Typography color="text.secondary">No donations yet. <Button onClick={() => navigate('/donate')}>Make your first donation</Button></Typography>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Receipt #</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell>Amount</TableCell>
                  <TableCell>Purpose</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Receipt</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {data.donations.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell>{d.receiptNumber ?? d.donationNumber}</TableCell>
                    <TableCell>{d.paidAt ? new Date(d.paidAt).toLocaleDateString() : '—'}</TableCell>
                    <TableCell>{formatAmount(d.amountPaise)}</TableCell>
                    <TableCell>{d.purpose}</TableCell>
                    <TableCell><Chip label={d.status} size="small" color={d.status === 'successful' ? 'success' : 'default'} /></TableCell>
                    <TableCell align="right">
                      {d.receiptNumber && (
                        <Button size="small" startIcon={<DownloadIcon />} onClick={() => void downloadReceipt(d.id)}>
                          PDF
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
