import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Box, Typography, Card, CardContent, TextField, Button, Grid2 as Grid, Alert,
  FormControlLabel, Checkbox, CircularProgress, MenuItem,
} from '@mui/material';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createDonationSchema } from '@avataar/shared-validation';
import type { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { Seo } from '@/components/Seo';
import { useAuth } from '@/features/auth/AuthContext';
import { createDonation, createDonationPaymentOrder, verifyDonationPayment, formatAmount } from '@/services/donations';
import { appConfig } from '@/config/app';

type FormData = z.infer<typeof createDonationSchema>;

const PURPOSES = [
  'General Fund',
  'Education Programs',
  'Healthcare Outreach',
  'Women Empowerment',
  'Emergency Relief',
];

export function DonatePage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const campaignState = location.state as { campaignId?: string; purpose?: string } | null;
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [amountRupees, setAmountRupees] = useState('500');

  const form = useForm<FormData>({
    resolver: zodResolver(createDonationSchema),
    defaultValues: {
      amountPaise: 50000,
      purpose: campaignState?.purpose ?? 'General Fund',
      campaignId: campaignState?.campaignId,
      donorDetails: {
        name: user?.name ?? '',
        email: user?.email ?? '',
        mobile: '',
        country: 'IN',
      },
      isAnonymous: false,
      consentDonorWall: false,
      consentCommunication: true,
      taxReceiptRequested: true,
    },
  });

  async function onSubmit(data: FormData) {
    setError(null);
    setLoading(true);
    try {
      const donation = await createDonation({
        ...data,
        amountPaise: Math.round(parseFloat(amountRupees) * 100),
      });
      const order = await createDonationPaymentOrder(donation.id);

      if (order.mockMode) {
        const mockPaymentId = `pay_mock_${Date.now()}`;
        await verifyDonationPayment({
          paymentId: order.paymentId,
          razorpayOrderId: order.orderId,
          razorpayPaymentId: mockPaymentId,
          razorpaySignature: `mock_${order.orderId}_${mockPaymentId}`,
        });
        navigate('/dashboard/donor');
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => {
        const options = {
          key: order.keyId || appConfig.razorpayKeyId,
          amount: order.amountPaise,
          currency: order.currency,
          order_id: order.orderId,
          name: appConfig.name,
          description: data.purpose,
          prefill: { name: data.donorDetails.name, email: data.donorDetails.email, contact: data.donorDetails.mobile },
          handler: async (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
            await verifyDonationPayment({
              paymentId: order.paymentId,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            navigate('/dashboard/donor');
          },
        };
        const rzp = new (window as unknown as { Razorpay: new (o: unknown) => { open: () => void } }).Razorpay(options);
        rzp.open();
      };
      document.body.appendChild(script);
    } catch {
      setError('Payment failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Box maxWidth="md" mx="auto">
      <Seo title={t('nav.donate')} description="Support Avataar's mission with your generous donation." />
      <Typography variant="h3" gutterBottom>{t('nav.donate')}</Typography>
      <Typography color="text.secondary" paragraph>
        Your contribution helps us transform lives through education, healthcare, and community development.
      </Typography>
      {campaignState?.campaignId && (
        <Alert severity="info" sx={{ mb: 2 }}>You are donating to a specific campaign.</Alert>
      )}

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Card>
        <CardContent>
          <Box component="form" onSubmit={form.handleSubmit(onSubmit)}>
            <Grid container spacing={2}>
              <Grid size={12}>
                <TextField
                  label="Donation Amount (₹)"
                  type="number"
                  fullWidth
                  required
                  value={amountRupees}
                  onChange={(e) => setAmountRupees(e.target.value)}
                  inputProps={{ min: 1 }}
                />
                <Typography variant="caption" color="text.secondary">
                  Selected: {formatAmount(Math.round(parseFloat(amountRupees || '0') * 100))}
                </Typography>
              </Grid>
              <Grid size={12}>
                <Controller name="purpose" control={form.control} render={({ field }) => (
                  <TextField {...field} select label="Purpose" fullWidth>
                    {PURPOSES.map((p) => <MenuItem key={p} value={p}>{p}</MenuItem>)}
                  </TextField>
                )} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Controller name="donorDetails.name" control={form.control} render={({ field, fieldState }) => (
                  <TextField {...field} label="Full Name" fullWidth required error={!!fieldState.error} helperText={fieldState.error?.message} />
                )} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Controller name="donorDetails.email" control={form.control} render={({ field, fieldState }) => (
                  <TextField {...field} label="Email" type="email" fullWidth required error={!!fieldState.error} helperText={fieldState.error?.message} />
                )} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Controller name="donorDetails.mobile" control={form.control} render={({ field, fieldState }) => (
                  <TextField {...field} label="Mobile" fullWidth required error={!!fieldState.error} helperText={fieldState.error?.message} />
                )} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Controller name="donorDetails.pan" control={form.control} render={({ field }) => (
                  <TextField {...field} label="PAN (for 80G receipt)" fullWidth />
                )} />
              </Grid>
              <Grid size={12}>
                <Controller name="isAnonymous" control={form.control} render={({ field }) => (
                  <FormControlLabel control={<Checkbox checked={field.value} onChange={(e) => field.onChange(e.target.checked)} />} label="Donate anonymously" />
                )} />
              </Grid>
              <Grid size={12}>
                <Controller name="taxReceiptRequested" control={form.control} render={({ field }) => (
                  <FormControlLabel control={<Checkbox checked={field.value} onChange={(e) => field.onChange(e.target.checked)} />} label="I need an 80G tax exemption receipt" />
                )} />
              </Grid>
              <Grid size={12}>
                <Controller name="consentCommunication" control={form.control} render={({ field }) => (
                  <FormControlLabel control={<Checkbox checked={field.value} onChange={(e) => field.onChange(e.target.checked)} />} label="Receive updates about our work" />
                )} />
              </Grid>
              <Grid size={12}>
                <Button type="submit" variant="contained" size="large" fullWidth disabled={loading}>
                  {loading ? <CircularProgress size={24} /> : `Donate ${formatAmount(Math.round(parseFloat(amountRupees || '0') * 100))}`}
                </Button>
              </Grid>
            </Grid>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}
