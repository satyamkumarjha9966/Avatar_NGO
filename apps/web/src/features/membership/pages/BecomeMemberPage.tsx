import { useState } from 'react';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import {
  Box, Typography, Card, CardContent, Button, Grid2 as Grid, TextField, MenuItem,
  Alert, Stepper, Step, StepLabel, CircularProgress, Chip, FormControlLabel, Checkbox,
} from '@mui/material';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createMembershipApplicationSchema } from '@avataar/shared-validation';
import type { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { Seo } from '@/components/Seo';
import { useAuth } from '@/features/auth/AuthContext';
import {
  fetchPublicMembershipPlans,
  createApplication,
  submitApplication,
  formatFee,
} from '@/services/membership';
import type { MembershipPlan } from '@avataar/shared-types';

type FormData = z.infer<typeof createMembershipApplicationSchema>;

const steps = ['Choose Plan', 'Personal Details', 'Review & Submit'];

export function BecomeMemberPage() {
  const { t, i18n } = useTranslation();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = useState(0);
  const [selectedPlan, setSelectedPlan] = useState<MembershipPlan | null>(null);
  const [applicationId, setApplicationId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const { data: plans, isLoading } = useQuery({
    queryKey: ['membership-plans'],
    queryFn: fetchPublicMembershipPlans,
  });

  const form = useForm<FormData>({
    resolver: zodResolver(createMembershipApplicationSchema),
    defaultValues: {
      planId: '',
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
      identityDocument: { type: 'aadhaar', number: '' },
      supportingDocuments: [],
      reasonForJoining: '',
      consentGiven: false as unknown as true,
      declarationAccepted: false as unknown as true,
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: FormData) => {
      const app = await createApplication(data);
      const submitted = await submitApplication(app.id);
      return submitted;
    },
    onSuccess: (app) => {
      setApplicationId(app.id);
      setSuccess('Your membership application has been submitted successfully. Our team will review it shortly.');
      setActiveStep(2);
    },
    onError: (err: { message?: string }) => {
      setError(err.message ?? 'Failed to submit application.');
    },
  });

  function onSelectPlan(plan: MembershipPlan) {
    setSelectedPlan(plan);
    form.setValue('planId', plan.id);
    setActiveStep(1);
  }

  function onSubmit(data: FormData) {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/become-a-member' } });
      return;
    }
    setError(null);
    createMutation.mutate(data);
  }

  const lang = i18n.language === 'hi' ? 'hi' : 'en';

  return (
    <Box>
      <Seo title={t('nav.membership')} description="Join Avataar as a member and support our mission." />
      <Typography variant="h3" gutterBottom>{t('nav.membership')}</Typography>
      <Typography color="text.secondary" paragraph>
        Become a member of Avataar and join our community of changemakers.
      </Typography>

      {!isAuthenticated && (
        <Alert severity="info" sx={{ mb: 3 }}>
          Please <RouterLink to="/login">login</RouterLink> or <RouterLink to="/register">register</RouterLink> to apply for membership.
        </Alert>
      )}

      <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
        {steps.map((label) => (
          <Step key={label}><StepLabel>{label}</StepLabel></Step>
        ))}
      </Stepper>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

      {activeStep === 0 && (
        <>
          {isLoading ? (
            <CircularProgress />
          ) : (
            <Grid container spacing={3}>
              {plans?.map((plan) => (
                <Grid key={plan.id} size={{ xs: 12, md: 4 }}>
                  <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                    <CardContent sx={{ flexGrow: 1 }}>
                      <Typography variant="h6">{plan.name[lang] ?? plan.name.en}</Typography>
                      <Chip
                        label={plan.planType === 'free' ? 'Free' : formatFee(plan.feeAmountPaise)}
                        color={plan.planType === 'free' ? 'success' : 'primary'}
                        size="small"
                        sx={{ my: 1 }}
                      />
                      <Typography variant="body2" color="text.secondary" paragraph>
                        {plan.description[lang] ?? plan.description.en}
                      </Typography>
                      <Typography variant="caption" display="block" gutterBottom>
                        Duration: {plan.duration === 'lifetime' ? 'Lifetime' : `${plan.durationMonths ?? 12} months`}
                      </Typography>
                      <ul style={{ paddingLeft: 20, margin: 0 }}>
                        {(plan.benefits[lang] ?? plan.benefits.en).map((b) => (
                          <li key={b}><Typography variant="body2">{b}</Typography></li>
                        ))}
                      </ul>
                    </CardContent>
                    <Box sx={{ p: 2 }}>
                      <Button variant="contained" fullWidth onClick={() => onSelectPlan(plan)}>
                        Select Plan
                      </Button>
                    </Box>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}
        </>
      )}

      {activeStep === 1 && selectedPlan && (
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Application for: {selectedPlan.name[lang] ?? selectedPlan.name.en}
            </Typography>
            <Box component="form" onSubmit={form.handleSubmit(onSubmit)}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Controller name="personalInfo.fullName" control={form.control} render={({ field, fieldState }) => (
                    <TextField {...field} label="Full Name" fullWidth required error={!!fieldState.error} helperText={fieldState.error?.message} />
                  )} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Controller name="personalInfo.dateOfBirth" control={form.control} render={({ field, fieldState }) => (
                    <TextField {...field} label="Date of Birth" type="date" fullWidth required InputLabelProps={{ shrink: true }} error={!!fieldState.error} helperText={fieldState.error?.message} />
                  )} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Controller name="personalInfo.email" control={form.control} render={({ field, fieldState }) => (
                    <TextField {...field} label="Email" type="email" fullWidth required error={!!fieldState.error} helperText={fieldState.error?.message} />
                  )} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Controller name="personalInfo.mobile" control={form.control} render={({ field, fieldState }) => (
                    <TextField {...field} label="Mobile (10 digits)" fullWidth required error={!!fieldState.error} helperText={fieldState.error?.message} />
                  )} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Controller name="personalInfo.gender" control={form.control} render={({ field }) => (
                    <TextField {...field} select label="Gender" fullWidth>
                      <MenuItem value="male">Male</MenuItem>
                      <MenuItem value="female">Female</MenuItem>
                      <MenuItem value="other">Other</MenuItem>
                      <MenuItem value="prefer_not_to_say">Prefer not to say</MenuItem>
                    </TextField>
                  )} />
                </Grid>
                <Grid size={12}>
                  <Controller name="personalInfo.address" control={form.control} render={({ field, fieldState }) => (
                    <TextField {...field} label="Address" fullWidth required error={!!fieldState.error} helperText={fieldState.error?.message} />
                  )} />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <Controller name="personalInfo.city" control={form.control} render={({ field, fieldState }) => (
                    <TextField {...field} label="City" fullWidth required error={!!fieldState.error} helperText={fieldState.error?.message} />
                  )} />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <Controller name="personalInfo.state" control={form.control} render={({ field, fieldState }) => (
                    <TextField {...field} label="State" fullWidth required error={!!fieldState.error} helperText={fieldState.error?.message} />
                  )} />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <Controller name="personalInfo.postalCode" control={form.control} render={({ field, fieldState }) => (
                    <TextField {...field} label="Postal Code" fullWidth required error={!!fieldState.error} helperText={fieldState.error?.message} />
                  )} />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <Controller name="emergencyContact.name" control={form.control} render={({ field, fieldState }) => (
                    <TextField {...field} label="Emergency Contact Name" fullWidth required error={!!fieldState.error} helperText={fieldState.error?.message} />
                  )} />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <Controller name="emergencyContact.mobile" control={form.control} render={({ field, fieldState }) => (
                    <TextField {...field} label="Emergency Contact Mobile" fullWidth required error={!!fieldState.error} helperText={fieldState.error?.message} />
                  )} />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <Controller name="emergencyContact.relation" control={form.control} render={({ field, fieldState }) => (
                    <TextField {...field} label="Relation" fullWidth required error={!!fieldState.error} helperText={fieldState.error?.message} />
                  )} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Controller name="identityDocument.type" control={form.control} render={({ field }) => (
                    <TextField {...field} select label="ID Document Type" fullWidth>
                      <MenuItem value="aadhaar">Aadhaar</MenuItem>
                      <MenuItem value="pan">PAN</MenuItem>
                      <MenuItem value="passport">Passport</MenuItem>
                      <MenuItem value="voter_id">Voter ID</MenuItem>
                      <MenuItem value="driving_license">Driving License</MenuItem>
                      <MenuItem value="other">Other</MenuItem>
                    </TextField>
                  )} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Controller name="identityDocument.number" control={form.control} render={({ field, fieldState }) => (
                    <TextField {...field} label="ID Document Number" fullWidth required error={!!fieldState.error} helperText={fieldState.error?.message} />
                  )} />
                </Grid>
                <Grid size={12}>
                  <Controller name="reasonForJoining" control={form.control} render={({ field, fieldState }) => (
                    <TextField {...field} label="Reason for Joining" fullWidth multiline rows={3} required error={!!fieldState.error} helperText={fieldState.error?.message} />
                  )} />
                </Grid>
                <Grid size={12}>
                  <Controller name="consentGiven" control={form.control} render={({ field }) => (
                    <FormControlLabel control={<Checkbox checked={field.value === true} onChange={(e) => field.onChange(e.target.checked || undefined)} />} label="I consent to data processing for membership purposes." />
                  )} />
                </Grid>
                <Grid size={12}>
                  <Controller name="declarationAccepted" control={form.control} render={({ field }) => (
                    <FormControlLabel control={<Checkbox checked={field.value === true} onChange={(e) => field.onChange(e.target.checked || undefined)} />} label="I declare that the information provided is true and accurate." />
                  )} />
                </Grid>
                <Grid size={12}>
                  <Button variant="outlined" onClick={() => setActiveStep(0)} sx={{ mr: 2 }}>Back</Button>
                  <Button type="submit" variant="contained" disabled={createMutation.isPending || !isAuthenticated}>
                    {createMutation.isPending ? 'Submitting...' : 'Submit Application'}
                  </Button>
                </Grid>
              </Grid>
            </Box>
          </CardContent>
        </Card>
      )}

      {activeStep === 2 && applicationId && (
        <Alert severity="success">
          Application {applicationId} submitted. Track status in your member portal after approval.
        </Alert>
      )}
    </Box>
  );
}
