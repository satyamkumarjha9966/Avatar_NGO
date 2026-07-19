import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Container,
  Link,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material';
import { registerSchema, type RegisterInput } from '@avataar/shared-validation';
import { useAuth, isApiError } from '../AuthContext';

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      preferredLanguage: 'en',
    },
  });

  const onSubmit = async (data: RegisterInput) => {
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);
    try {
      const message = await registerUser(data);
      setSuccess(message);
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      if (isApiError(err)) {
        setError(err.message);
      } else {
        setError('Registration failed. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Card>
        <CardContent sx={{ p: 4 }}>
          <Typography variant="h4" component="h1" gutterBottom textAlign="center">
            Register
          </Typography>

          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

          <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
            <TextField {...register('name')} label="Full Name" fullWidth margin="normal" error={!!errors.name} helperText={errors.name?.message} />
            <TextField {...register('email')} label="Email" type="email" fullWidth margin="normal" error={!!errors.email} helperText={errors.email?.message} />
            <TextField {...register('password')} label="Password" type="password" fullWidth margin="normal" error={!!errors.password} helperText={errors.password?.message} />
            <TextField {...register('confirmPassword')} label="Confirm Password" type="password" fullWidth margin="normal" error={!!errors.confirmPassword} helperText={errors.confirmPassword?.message} />
            <TextField {...register('preferredLanguage')} label="Preferred Language" select fullWidth margin="normal">
              <MenuItem value="en">English</MenuItem>
              <MenuItem value="hi">हिन्दी</MenuItem>
            </TextField>
            <Button type="submit" variant="contained" fullWidth size="large" sx={{ mt: 2 }} disabled={isSubmitting}>
              {isSubmitting ? 'Creating account...' : 'Create Account'}
            </Button>
          </Box>

          <Typography variant="body2" sx={{ mt: 3, textAlign: 'center' }}>
            Already have an account?{' '}
            <Link component={RouterLink} to="/login">Login</Link>
          </Typography>
        </CardContent>
      </Card>
    </Container>
  );
}
