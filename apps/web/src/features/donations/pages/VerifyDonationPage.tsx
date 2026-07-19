import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Box, Typography, Card, CardContent, TextField, Button, Alert, CircularProgress, Chip } from '@mui/material';
import { useMutation } from '@tanstack/react-query';
import { Seo } from '@/components/Seo';
import { verifyDonationPublic, formatAmount } from '@/services/donations';

export function VerifyDonationPage() {
  const { receiptNumber } = useParams();
  const [input, setInput] = useState(receiptNumber ?? '');

  const mutation = useMutation({
    mutationFn: () => verifyDonationPublic(input.trim()),
  });

  return (
    <Box maxWidth="sm" mx="auto">
      <Seo title="Donation Verification" description="Verify Avataar donation receipts." />
      <Typography variant="h4" gutterBottom>Donation Receipt Verification</Typography>
      <Typography color="text.secondary" paragraph>
        Enter a receipt number to verify donation authenticity.
      </Typography>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <TextField label="Receipt Number" fullWidth value={input} onChange={(e) => setInput(e.target.value)} sx={{ mb: 2 }} />
          <Button variant="contained" onClick={() => mutation.mutate()} disabled={!input.trim() || mutation.isPending}>
            Verify
          </Button>
        </CardContent>
      </Card>

      {mutation.isPending && <CircularProgress />}
      {mutation.isError && <Alert severity="error">Receipt not found.</Alert>}
      {mutation.data && (
        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
              <Typography variant="h6">Verification Result</Typography>
              <Chip label={mutation.data.isValid ? 'Valid' : 'Invalid'} color={mutation.data.isValid ? 'success' : 'error'} />
            </Box>
            <Typography><strong>Receipt #:</strong> {mutation.data.receiptNumber}</Typography>
            <Typography><strong>Donor:</strong> {mutation.data.donorName}</Typography>
            <Typography><strong>Amount:</strong> {formatAmount(mutation.data.amountPaise)}</Typography>
            <Typography><strong>Purpose:</strong> {mutation.data.purpose}</Typography>
            <Typography><strong>Date:</strong> {new Date(mutation.data.receiptDate).toLocaleDateString()}</Typography>
            <Typography><strong>Financial Year:</strong> {mutation.data.financialYear}</Typography>
          </CardContent>
        </Card>
      )}
    </Box>
  );
}
