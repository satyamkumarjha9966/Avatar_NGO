import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Container,
  TextField,
  Typography,
} from '@mui/material';
import { changePasswordSchema } from '@avataar/shared-validation';
import type { z } from 'zod';
import { changePassword } from '@/services/auth';
import { useAuth, isApiError } from '../AuthContext';

type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

function getDashboardPath(roles: string[]): string {
  if (roles.includes('super_admin') || roles.includes('ngo_admin')) return '/dashboard/admin';
  if (roles.includes('finance_manager')) return '/dashboard/finance';
  if (roles.includes('program_manager')) return '/dashboard/programs';
  if (roles.includes('volunteer_coordinator')) return '/dashboard/volunteers';
  if (roles.includes('content_manager')) return '/dashboard/cms';
  if (roles.includes('auditor')) return '/dashboard/audit';
  if (roles.includes('member')) return '/dashboard/member';
  if (roles.includes('volunteer')) return '/dashboard/volunteer';
  if (roles.includes('donor')) return '/dashboard/donor';
  return '/dashboard';
}

export function ChangePasswordPage() {
  const { user, isLoading, isAuthenticated, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', password: '', confirmPassword: '' },
  });

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      navigate('/login', { replace: true });
      return;
    }
    if (user && !user.mustChangePassword) {
      navigate(getDashboardPath(user.roles), { replace: true });
    }
  }, [isLoading, isAuthenticated, user, navigate]);

  const onSubmit = async (data: ChangePasswordInput) => {
    setError(null);
    setIsSubmitting(true);
    try {
      await changePassword(data.currentPassword, data.password, data.confirmPassword);
      await refreshUser();
      navigate(getDashboardPath(user?.roles ?? []), { replace: true });
    } catch (err: unknown) {
      if (isApiError(err)) {
        setError(err.message);
      } else {
        setError('Failed to change password. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading || !user?.mustChangePassword) {
    return null;
  }

  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Card>
        <CardContent sx={{ p: 4 }}>
          <Typography variant="h4" component="h1" gutterBottom textAlign="center">
            Change Password
          </Typography>
          <Typography color="text.secondary" textAlign="center" sx={{ mb: 3 }}>
            You must set a new password before continuing.
          </Typography>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
            <TextField
              {...register('currentPassword')}
              label="Current Password"
              type="password"
              fullWidth
              margin="normal"
              autoComplete="current-password"
              error={!!errors.currentPassword}
              helperText={errors.currentPassword?.message}
            />
            <TextField
              {...register('password')}
              label="New Password"
              type="password"
              fullWidth
              margin="normal"
              autoComplete="new-password"
              error={!!errors.password}
              helperText={errors.password?.message}
            />
            <TextField
              {...register('confirmPassword')}
              label="Confirm New Password"
              type="password"
              fullWidth
              margin="normal"
              autoComplete="new-password"
              error={!!errors.confirmPassword}
              helperText={errors.confirmPassword?.message}
            />
            <Button type="submit" variant="contained" fullWidth size="large" sx={{ mt: 2 }} disabled={isSubmitting}>
              {isSubmitting ? 'Updating...' : 'Update Password'}
            </Button>
          </Box>
        </CardContent>
      </Card>
    </Container>
  );
}
