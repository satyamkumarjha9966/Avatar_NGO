import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Card, CardContent, Button, Grid2 as Grid, TextField, MenuItem,
  Alert, CircularProgress, Chip, FormControlLabel, Checkbox,
} from '@mui/material';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createVolunteerApplicationSchema } from '@avataar/shared-validation';
import type { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { Seo } from '@/components/Seo';
import { useAuth } from '@/features/auth/AuthContext';
import { fetchPublicOpportunities, submitVolunteerApplication } from '@/services/volunteers';
import type { VolunteerOpportunity } from '@avataar/shared-types';

type FormData = z.infer<typeof createVolunteerApplicationSchema>;

export function VolunteerApplyPage() {
  const { t, i18n } = useTranslation();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const { data: opportunities, isLoading: loadingOpportunities } = useQuery({
    queryKey: ['volunteer-opportunities'],
    queryFn: fetchPublicOpportunities,
  });

  const form = useForm<FormData>({
    resolver: zodResolver(createVolunteerApplicationSchema),
    defaultValues: {
      personalInfo: {
        fullName: user?.name ?? '',
        email: user?.email ?? '',
        mobile: '',
        gender: 'prefer_not_to_say',
        preferredLanguage: (i18n.language as 'en' | 'hi') ?? 'en',
        address: '',
        city: '',
        state: '',
        postalCode: '',
        dateOfBirth: '',
      },
      emergencyContact: { name: '', mobile: '', relation: '' },
      skills: [],
      availability: '',
      motivation: '',
      consentGiven: false as unknown as true,
      declarationAccepted: false as unknown as true,
    },
  });

  const submitMutation = useMutation({
    mutationFn: submitVolunteerApplication,
    onSuccess: () => {
      setSuccess('Your volunteer application has been submitted. Our team will review it shortly.');
      setError(null);
    },
    onError: (err: { message?: string }) => {
      setError(err.message ?? 'Failed to submit application.');
    },
  });

  function onSubmit(data: FormData) {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/volunteer' } });
      return;
    }
    setError(null);
    submitMutation.mutate(data);
  }

  const lang = i18n.language === 'hi' ? 'hi' : 'en';

  return (
    <Box>
      <Seo title={t('nav.volunteer', 'Volunteer')} />
      <Typography variant="h3" gutterBottom fontWeight={700}>
        {t('nav.volunteer', 'Volunteer With Us')}
      </Typography>
      <Typography color="text.secondary" paragraph>
        Join our volunteer community and make a difference in education, healthcare, and community development.
      </Typography>

      {success ? (
        <Alert severity="success" sx={{ mb: 3 }}>
          {success}
          <Box sx={{ mt: 2 }}>
            <Button component={RouterLink} to="/dashboard/volunteer" variant="contained">
              Go to Volunteer Portal
            </Button>
          </Box>
        </Alert>
      ) : (
        <>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

          <Grid container spacing={4}>
            <Grid size={{ xs: 12, md: 5 }}>
              <Typography variant="h6" gutterBottom>Open Opportunities</Typography>
              {loadingOpportunities ? (
                <CircularProgress size={24} />
              ) : !opportunities?.length ? (
                <Alert severity="info">No open opportunities at the moment. You can still apply to join our volunteer pool.</Alert>
              ) : (
                opportunities.map((opp: VolunteerOpportunity) => (
                  <Card key={opp.id} sx={{ mb: 2 }}>
                    <CardContent>
                      <Typography variant="subtitle1" fontWeight={600}>
                        {opp.title[lang] ?? opp.title.en}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" paragraph>
                        {opp.description[lang] ?? opp.description.en}
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                        <Chip label={opp.location} size="small" />
                        <Chip label={`${opp.assignedCount}/${opp.slots} filled`} size="small" color="primary" variant="outlined" />
                        <Chip label={new Date(opp.startDate).toLocaleDateString()} size="small" variant="outlined" />
                      </Box>
                    </CardContent>
                  </Card>
                ))
              )}
            </Grid>

            <Grid size={{ xs: 12, md: 7 }}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>Volunteer Application</Typography>
                  {!isAuthenticated && (
                    <Alert severity="warning" sx={{ mb: 2 }}>
                      Please <RouterLink to="/login">log in</RouterLink> or <RouterLink to="/register">register</RouterLink> to apply.
                    </Alert>
                  )}
                  <Box component="form" onSubmit={form.handleSubmit(onSubmit)} noValidate>
                    <Grid container spacing={2}>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <TextField label="Full Name" fullWidth required {...form.register('personalInfo.fullName')} error={!!form.formState.errors.personalInfo?.fullName} />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <TextField label="Email" type="email" fullWidth required {...form.register('personalInfo.email')} />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <TextField label="Mobile" fullWidth required {...form.register('personalInfo.mobile')} />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <TextField label="Date of Birth" type="date" fullWidth required InputLabelProps={{ shrink: true }} {...form.register('personalInfo.dateOfBirth')} />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <TextField select label="Gender" fullWidth {...form.register('personalInfo.gender')}>
                          <MenuItem value="male">Male</MenuItem>
                          <MenuItem value="female">Female</MenuItem>
                          <MenuItem value="other">Other</MenuItem>
                          <MenuItem value="prefer_not_to_say">Prefer not to say</MenuItem>
                        </TextField>
                      </Grid>
                      <Grid size={{ xs: 12 }}>
                        <TextField label="Address" fullWidth required {...form.register('personalInfo.address')} />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 4 }}>
                        <TextField label="City" fullWidth required {...form.register('personalInfo.city')} />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 4 }}>
                        <TextField label="State" fullWidth required {...form.register('personalInfo.state')} />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 4 }}>
                        <TextField label="Postal Code" fullWidth required {...form.register('personalInfo.postalCode')} />
                      </Grid>
                      <Grid size={{ xs: 12 }}>
                        <TextField label="Skills (comma-separated)" fullWidth required placeholder="communication, teaching" onChange={(e) => form.setValue('skills', e.target.value.split(',').map((s) => s.trim()).filter(Boolean))} />
                      </Grid>
                      <Grid size={{ xs: 12 }}>
                        <TextField label="Availability" fullWidth required placeholder="weekends, weekdays, flexible" {...form.register('availability')} />
                      </Grid>
                      <Grid size={{ xs: 12 }}>
                        <TextField label="Why do you want to volunteer?" fullWidth required multiline rows={3} {...form.register('motivation')} />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 4 }}>
                        <TextField label="Emergency Contact Name" fullWidth required {...form.register('emergencyContact.name')} />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 4 }}>
                        <TextField label="Emergency Mobile" fullWidth required {...form.register('emergencyContact.mobile')} />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 4 }}>
                        <TextField label="Relation" fullWidth required {...form.register('emergencyContact.relation')} />
                      </Grid>
                      <Grid size={{ xs: 12 }}>
                        <Controller name="consentGiven" control={form.control} render={({ field }) => (
                          <FormControlLabel control={<Checkbox checked={field.value === true} onChange={(e) => field.onChange(e.target.checked ? true : false)} />} label="I consent to data processing for volunteer management." />
                        )} />
                      </Grid>
                      <Grid size={{ xs: 12 }}>
                        <Controller name="declarationAccepted" control={form.control} render={({ field }) => (
                          <FormControlLabel control={<Checkbox checked={field.value === true} onChange={(e) => field.onChange(e.target.checked ? true : false)} />} label="I declare that the information provided is accurate." />
                        )} />
                      </Grid>
                      <Grid size={{ xs: 12 }}>
                        <Button type="submit" variant="contained" size="large" disabled={submitMutation.isPending || !isAuthenticated}>
                          {submitMutation.isPending ? 'Submitting...' : 'Submit Application'}
                        </Button>
                      </Grid>
                    </Grid>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </>
      )}
    </Box>
  );
}
