import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Card, CardContent, Grid2 as Grid, Chip, Button, Alert, CircularProgress,
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import { useQuery } from '@tanstack/react-query';
import { fetchMemberPortal, fetchMyApplications, formatFee, getIdCardDownloadUrl, getCertificateDownloadUrl, createPaymentOrder, verifyPayment } from '@/services/membership';
import { useAuth } from '@/features/auth/AuthContext';
import { apiClient } from '@/services/api';

async function downloadDocument(url: string, filename: string) {
  const response = await apiClient.get(url.replace(apiClient.defaults.baseURL ?? '', ''), {
    responseType: 'blob',
  });
  const blob = new Blob([response.data], { type: 'application/pdf' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
}

export function MemberPortalPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data: portal, isLoading } = useQuery({
    queryKey: ['member-portal'],
    queryFn: fetchMemberPortal,
  });

  const { data: applications } = useQuery({
    queryKey: ['my-applications'],
    queryFn: fetchMyApplications,
  });

  if (isLoading) {
    return <CircularProgress />;
  }

  if (!portal?.member) {
    const pendingApp = applications?.find((a) =>
      ['draft', 'submitted', 'under_review', 'payment_pending', 'additional_information_required'].includes(a.status),
    );

    async function handlePendingPayment(appId: string) {
      const order = await createPaymentOrder(appId);
      if (order.mockMode) {
        const mockPaymentId = `pay_mock_${Date.now()}`;
        await verifyPayment({
          paymentId: order.paymentId,
          razorpayOrderId: order.orderId,
          razorpayPaymentId: mockPaymentId,
          razorpaySignature: `mock_${order.orderId}_${mockPaymentId}`,
        });
        window.location.reload();
      }
    }

    return (
      <Box>
        <Typography variant="h4" gutterBottom>Member Portal</Typography>
        {pendingApp ? (
          <>
            <Alert severity="info" sx={{ mb: 2 }}>
              Your application ({pendingApp.applicationNumber}) is currently <strong>{pendingApp.status.replace(/_/g, ' ')}</strong>.
            </Alert>
            {pendingApp.status === 'payment_pending' && (
              <Button variant="contained" onClick={() => void handlePendingPayment(pendingApp.id)} sx={{ mb: 2 }}>
                Pay Membership Fee
              </Button>
            )}
          </>
        ) : (
          <Alert severity="info" sx={{ mb: 2 }}>
            You are not yet a member. <Button onClick={() => navigate('/become-a-member')}>Apply Now</Button>
          </Alert>
        )}
        <Typography color="text.secondary">Welcome, {user?.name}.</Typography>
      </Box>
    );
  }

  const { member, plan, renewals } = portal;
  const statusColor = member.status === 'active' ? 'success' : member.status === 'expiring_soon' ? 'warning' : 'default';

  return (
    <Box>
      <Typography variant="h4" gutterBottom>Member Portal</Typography>
      <Typography color="text.secondary" paragraph>Welcome, {member.personalInfo.fullName}.</Typography>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">Membership Details</Typography>
                <Chip label={member.status.replace(/_/g, ' ')} color={statusColor} />
              </Box>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="body2" color="text.secondary">Member ID</Typography>
                  <Typography variant="body1" fontWeight="bold">{member.memberNumber}</Typography>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="body2" color="text.secondary">Certificate #</Typography>
                  <Typography variant="body1">{member.certificateNumber}</Typography>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="body2" color="text.secondary">Plan</Typography>
                  <Typography variant="body1">{plan?.name.en ?? member.planSnapshot.name.en}</Typography>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="body2" color="text.secondary">Joined</Typography>
                  <Typography variant="body1">{new Date(member.joinedAt).toLocaleDateString()}</Typography>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="body2" color="text.secondary">Expires</Typography>
                  <Typography variant="body1">
                    {member.expiresAt ? new Date(member.expiresAt).toLocaleDateString() : 'Lifetime'}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="body2" color="text.secondary">Fee</Typography>
                  <Typography variant="body1">{formatFee(member.planSnapshot.feeAmountPaise)}</Typography>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Documents</Typography>
              <Button
                variant="outlined"
                fullWidth
                startIcon={<DownloadIcon />}
                sx={{ mb: 1 }}
                onClick={() => void downloadDocument(getIdCardDownloadUrl(), 'member-id-card.pdf')}
              >
                Download ID Card
              </Button>
              <Button
                variant="outlined"
                fullWidth
                startIcon={<DownloadIcon />}
                onClick={() => void downloadDocument(getCertificateDownloadUrl(), 'membership-certificate.pdf')}
              >
                Download Certificate
              </Button>
            </CardContent>
          </Card>
        </Grid>

        {renewals.length > 0 && (
          <Grid size={12}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>Renewal History</Typography>
                {renewals.map((r) => (
                  <Typography key={r.id} variant="body2">
                    Renewed {new Date(r.renewedAt).toLocaleDateString()} — {formatFee(r.feeAmountPaise)}
                  </Typography>
                ))}
              </CardContent>
            </Card>
          </Grid>
        )}
      </Grid>
    </Box>
  );
}
