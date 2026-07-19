import { useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Box, Typography, Card, CardContent, TextField, Button, Alert, CircularProgress, Chip,
} from '@mui/material';
import { useMutation } from '@tanstack/react-query';
import { Seo } from '@/components/Seo';
import { verifyMemberPublic, verifyCertificatePublic } from '@/services/membership';

export function VerifyMemberPage() {
  const { code } = useParams();
  const [inputCode, setInputCode] = useState(code ?? '');

  const mutation = useMutation({
    mutationFn: () => verifyMemberPublic(inputCode.trim()),
  });

  return (
    <Box maxWidth="sm" mx="auto">
      <Seo title="Member ID Verification" description="Verify Avataar member ID cards." />
      <Typography variant="h4" gutterBottom>Member ID Verification</Typography>
      <Typography color="text.secondary" paragraph>
        Enter the verification code from a member ID card to confirm membership status.
      </Typography>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <TextField
            label="Verification Code"
            fullWidth
            value={inputCode}
            onChange={(e) => setInputCode(e.target.value)}
            sx={{ mb: 2 }}
          />
          <Button variant="contained" onClick={() => mutation.mutate()} disabled={!inputCode.trim() || mutation.isPending}>
            Verify
          </Button>
        </CardContent>
      </Card>

      {mutation.isPending && <CircularProgress />}
      {mutation.isError && <Alert severity="error">Member not found or invalid code.</Alert>}
      {mutation.data && (
        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
              <Typography variant="h6">Verification Result</Typography>
              <Chip label={mutation.data.isValid ? 'Valid' : 'Invalid'} color={mutation.data.isValid ? 'success' : 'error'} />
            </Box>
            <Typography><strong>Name:</strong> {mutation.data.fullName}</Typography>
            <Typography><strong>Member ID:</strong> {mutation.data.memberNumber}</Typography>
            <Typography><strong>Plan:</strong> {mutation.data.planName}</Typography>
            <Typography><strong>Status:</strong> {mutation.data.status}</Typography>
            <Typography><strong>Joined:</strong> {new Date(mutation.data.joinedAt).toLocaleDateString()}</Typography>
            {mutation.data.expiresAt && (
              <Typography><strong>Expires:</strong> {new Date(mutation.data.expiresAt).toLocaleDateString()}</Typography>
            )}
          </CardContent>
        </Card>
      )}
    </Box>
  );
}

export function VerifyCertificatePage() {
  const { code } = useParams();
  const [inputCode, setInputCode] = useState(code ?? '');

  const mutation = useMutation({
    mutationFn: () => verifyCertificatePublic(inputCode.trim()),
  });

  return (
    <Box maxWidth="sm" mx="auto">
      <Seo title="Certificate Verification" description="Verify Avataar membership certificates." />
      <Typography variant="h4" gutterBottom>Certificate Verification</Typography>
      <Typography color="text.secondary" paragraph>
        Enter a certificate number to verify membership certificate authenticity.
      </Typography>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <TextField
            label="Certificate Number"
            fullWidth
            value={inputCode}
            onChange={(e) => setInputCode(e.target.value)}
            sx={{ mb: 2 }}
          />
          <Button variant="contained" onClick={() => mutation.mutate()} disabled={!inputCode.trim() || mutation.isPending}>
            Verify
          </Button>
        </CardContent>
      </Card>

      {mutation.isPending && <CircularProgress />}
      {mutation.isError && <Alert severity="error">Certificate not found or invalid.</Alert>}
      {mutation.data && (
        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
              <Typography variant="h6">Verification Result</Typography>
              <Chip label={mutation.data.isValid ? 'Valid' : 'Invalid'} color={mutation.data.isValid ? 'success' : 'error'} />
            </Box>
            <Typography><strong>Name:</strong> {mutation.data.fullName}</Typography>
            <Typography><strong>Certificate #:</strong> {mutation.data.certificateNumber}</Typography>
            <Typography><strong>Member ID:</strong> {mutation.data.memberNumber}</Typography>
            <Typography><strong>Category:</strong> {mutation.data.membershipCategory}</Typography>
            <Typography><strong>Issue Date:</strong> {new Date(mutation.data.issueDate).toLocaleDateString()}</Typography>
            {mutation.data.expiryDate && (
              <Typography><strong>Valid Until:</strong> {new Date(mutation.data.expiryDate).toLocaleDateString()}</Typography>
            )}
          </CardContent>
        </Card>
      )}
    </Box>
  );
}
