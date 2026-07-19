import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Typography, TextField, Button, Card, CardContent, Alert } from '@mui/material';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { forgotPasswordSchema } from '@avataar/shared-validation';
import type { z } from 'zod';
import { Seo } from '@/components/Seo';
import { apiClient } from '@/services/api';

type FormData = z.infer<typeof forgotPasswordSchema>;

export function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<FormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  async function onSubmit(data: FormData) {
    setError(null);
    try {
      await apiClient.post('/auth/forgot-password', data);
      setSubmitted(true);
    } catch {
      setError('Unable to process request. Please try again.');
    }
  }

  return (
    <Box maxWidth="sm" mx="auto">
      <Seo title="Forgot Password" />
      <Typography variant="h4" gutterBottom>Forgot Password</Typography>
      <Typography color="text.secondary" paragraph>
        Enter your email address and we will send you a reset link if an account exists.
      </Typography>

      {submitted ? (
        <Alert severity="success">
          If an account exists for that email, a password reset link has been sent.
        </Alert>
      ) : (
        <Card>
          <CardContent>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            <Box component="form" onSubmit={form.handleSubmit(onSubmit)}>
              <TextField
                {...form.register('email')}
                label="Email"
                type="email"
                fullWidth
                required
                error={!!form.formState.errors.email}
                helperText={form.formState.errors.email?.message}
                sx={{ mb: 2 }}
              />
              <Button type="submit" variant="contained" fullWidth disabled={form.formState.isSubmitting}>
                Send Reset Link
              </Button>
            </Box>
          </CardContent>
        </Card>
      )}

      <Button component={RouterLink} to="/login" sx={{ mt: 2 }}>Back to Login</Button>
    </Box>
  );
}
