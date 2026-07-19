import { useState } from 'react';
import {
  Box, Typography, Tabs, Tab, Card, CardContent, TextField, Button, Alert, Grid2 as Grid,
} from '@mui/material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/services/api';
import type { ApiResponse } from '@avataar/shared-types';
import type { OrganizationSettings, CmsPage } from '@avataar/shared-types';
import { getLocalized } from '@/services/public';
import { useAuth } from '@/features/auth/AuthContext';

async function fetchSettings() {
  const { data } = await apiClient.get<ApiResponse<OrganizationSettings>>('/settings');
  if (!data.success) throw data;
  return data.data;
}

async function fetchCmsPages() {
  const { data } = await apiClient.get<ApiResponse<CmsPage[]>>('/cms/pages');
  if (!data.success) throw data;
  return data.data;
}

export function CmsDashboardPage() {
  const { hasPermission } = useAuth();
  const canManageSettings = hasPermission('settings.manage');
  const [tab, setTab] = useState(0);
  const queryClient = useQueryClient();

  const { data: settings } = useQuery({ queryKey: ['cms-settings'], queryFn: fetchSettings });
  const { data: pages } = useQuery({ queryKey: ['cms-pages'], queryFn: fetchCmsPages });

  const updateSettings = useMutation({
    mutationFn: async (payload: Partial<OrganizationSettings>) => {
      const { data } = await apiClient.patch<ApiResponse<OrganizationSettings>>('/settings', payload);
      if (!data.success) throw data;
      return data.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cms-settings'] }),
  });

  const [form, setForm] = useState({ email: '', phone: '' });

  return (
    <Box>
      <Typography variant="h4" gutterBottom>CMS Dashboard</Typography>
      <Tabs value={tab} onChange={(_, v: number) => setTab(v)} sx={{ mb: 3 }}>
        <Tab label="Branding & Settings" />
        <Tab label="Pages" />
        <Tab label="Content" />
      </Tabs>

      {tab === 0 && settings && (
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>Organization Settings</Typography>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Organization Name (EN)" fullWidth defaultValue={settings.name.en} disabled />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Email" fullWidth value={form.email || settings.email} onChange={(e) => setForm({ ...form, email: e.target.value })} disabled={!canManageSettings} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Phone" fullWidth value={form.phone || settings.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} disabled={!canManageSettings} />
              </Grid>
              <Grid size={12}>
                {canManageSettings ? (
                  <Button variant="contained" onClick={() => updateSettings.mutate({ email: form.email || settings.email, phone: form.phone })} disabled={updateSettings.isPending}>
                    Save Settings
                  </Button>
                ) : (
                  <Typography variant="body2" color="text.secondary">You can view settings but cannot edit them.</Typography>
                )}
                {updateSettings.isSuccess && <Alert severity="success" sx={{ mt: 2 }}>Settings saved.</Alert>}
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      )}

      {tab === 1 && (
        <Grid container spacing={2}>
          {pages?.map((page) => (
            <Grid key={page.id} size={{ xs: 12, md: 6 }}>
              <Card>
                <CardContent>
                  <Typography variant="h6">{getLocalized(page.title, 'en')}</Typography>
                  <Typography variant="body2" color="text.secondary">/{page.slug} — {page.status}</Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
          {!pages?.length && <Typography color="text.secondary">No pages yet. Run seed or create via API.</Typography>}
        </Grid>
      )}

      {tab === 2 && (
        <Typography color="text.secondary">
          Manage blogs, news, team, FAQs, and galleries from the CMS API. Full editor UI will be expanded in later phases.
        </Typography>
      )}
    </Box>
  );
}
