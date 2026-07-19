import { useState } from 'react';
import {
  Box, Typography, Card, CardContent, Table, TableBody, TableCell, TableHead, TableRow,
  Chip, Button, Tabs, Tab, Alert, Dialog, DialogTitle, DialogContent, DialogActions, TextField,
} from '@mui/material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  fetchAdminPrograms,
  fetchAdminBeneficiaries,
  publishProgram,
  createProgram,
  createBeneficiary,
} from '@/services/programs';
import { useAuth } from '@/features/auth/AuthContext';

export function ProgramsAdminPage() {
  const { hasPermission } = useAuth();
  const canCreateProgram = hasPermission('programs.create');
  const canPublishProgram = hasPermission('programs.publish');
  const canCreateBeneficiary = hasPermission('beneficiaries.create');
  const queryClient = useQueryClient();
  const [tab, setTab] = useState(0);
  const [showProgramDialog, setShowProgramDialog] = useState(false);
  const [showBeneficiaryDialog, setShowBeneficiaryDialog] = useState(false);
  const [programForm, setProgramForm] = useState({ name: '', slug: '', summary: '', description: '' });
  const [beneficiaryForm, setBeneficiaryForm] = useState({ fullName: '', city: '', state: '' });

  const { data: programs, isLoading: programsLoading } = useQuery({
    queryKey: ['admin-programs'],
    queryFn: fetchAdminPrograms,
  });

  const { data: beneficiaries, isLoading: beneficiariesLoading } = useQuery({
    queryKey: ['admin-beneficiaries'],
    queryFn: fetchAdminBeneficiaries,
  });

  const publishMutation = useMutation({
    mutationFn: publishProgram,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-programs'] }),
  });

  const createProgramMutation = useMutation({
    mutationFn: createProgram,
    onSuccess: () => {
      setShowProgramDialog(false);
      setProgramForm({ name: '', slug: '', summary: '', description: '' });
      queryClient.invalidateQueries({ queryKey: ['admin-programs'] });
    },
  });

  const createBeneficiaryMutation = useMutation({
    mutationFn: createBeneficiary,
    onSuccess: () => {
      setShowBeneficiaryDialog(false);
      setBeneficiaryForm({ fullName: '', city: '', state: '' });
      queryClient.invalidateQueries({ queryKey: ['admin-beneficiaries'] });
    },
  });

  return (
    <Box>
      <Typography variant="h4" gutterBottom>Programs & Beneficiaries</Typography>
      <Typography color="text.secondary" paragraph>Manage NGO programs, projects, and beneficiary records.</Typography>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
        <Tab label="Programs" />
        <Tab label="Beneficiaries" />
      </Tabs>

      {tab === 0 && (
        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
              <Typography variant="h6">Programs</Typography>
              {canCreateProgram && (
                <Button variant="contained" onClick={() => setShowProgramDialog(true)}>Add Program</Button>
              )}
            </Box>
            {programsLoading ? (
              <Typography>Loading...</Typography>
            ) : !programs?.length ? (
              <Alert severity="info">No programs yet. Create your first program.</Alert>
            ) : (
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Name</TableCell>
                    <TableCell>Slug</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Beneficiaries</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {programs.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>{p.name.en}</TableCell>
                      <TableCell>{p.slug}</TableCell>
                      <TableCell><Chip label={p.status} size="small" /></TableCell>
                      <TableCell>{p.beneficiaryCount}</TableCell>
                      <TableCell align="right">
                        {canPublishProgram && p.status === 'draft' && (
                          <Button size="small" onClick={() => publishMutation.mutate(p.id)}>Publish</Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {tab === 1 && (
        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
              <Typography variant="h6">Beneficiaries</Typography>
              {canCreateBeneficiary && (
                <Button variant="contained" onClick={() => setShowBeneficiaryDialog(true)}>Add Beneficiary</Button>
              )}
            </Box>
            {beneficiariesLoading ? (
              <Typography>Loading...</Typography>
            ) : !beneficiaries?.length ? (
              <Alert severity="info">No beneficiaries registered yet.</Alert>
            ) : (
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Number</TableCell>
                    <TableCell>Name</TableCell>
                    <TableCell>City</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Aadhaar</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {beneficiaries.map((b) => (
                    <TableRow key={b.id}>
                      <TableCell>{b.beneficiaryNumber}</TableCell>
                      <TableCell>{b.fullName}</TableCell>
                      <TableCell>{b.city ?? '—'}</TableCell>
                      <TableCell><Chip label={b.status} size="small" /></TableCell>
                      <TableCell>{b.aadhaarMasked ?? '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      <Dialog open={showProgramDialog} onClose={() => setShowProgramDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create Program</DialogTitle>
        <DialogContent>
          <TextField label="Name" fullWidth value={programForm.name} onChange={(e) => setProgramForm({ ...programForm, name: e.target.value })} sx={{ mt: 1, mb: 2 }} />
          <TextField label="Slug" fullWidth value={programForm.slug} onChange={(e) => setProgramForm({ ...programForm, slug: e.target.value })} sx={{ mb: 2 }} />
          <TextField label="Summary" fullWidth multiline rows={2} value={programForm.summary} onChange={(e) => setProgramForm({ ...programForm, summary: e.target.value })} sx={{ mb: 2 }} />
          <TextField label="Description (HTML)" fullWidth multiline rows={3} value={programForm.description} onChange={(e) => setProgramForm({ ...programForm, description: e.target.value })} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowProgramDialog(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!programForm.name || !programForm.slug}
            onClick={() => createProgramMutation.mutate({
              name: { en: programForm.name },
              slug: programForm.slug,
              summary: { en: programForm.summary },
              description: { en: programForm.description || '<p></p>' },
            })}
          >
            Create
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={showBeneficiaryDialog} onClose={() => setShowBeneficiaryDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add Beneficiary</DialogTitle>
        <DialogContent>
          <TextField label="Full Name" fullWidth value={beneficiaryForm.fullName} onChange={(e) => setBeneficiaryForm({ ...beneficiaryForm, fullName: e.target.value })} sx={{ mt: 1, mb: 2 }} />
          <TextField label="City" fullWidth value={beneficiaryForm.city} onChange={(e) => setBeneficiaryForm({ ...beneficiaryForm, city: e.target.value })} sx={{ mb: 2 }} />
          <TextField label="State" fullWidth value={beneficiaryForm.state} onChange={(e) => setBeneficiaryForm({ ...beneficiaryForm, state: e.target.value })} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowBeneficiaryDialog(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!beneficiaryForm.fullName}
            onClick={() => createBeneficiaryMutation.mutate(beneficiaryForm)}
          >
            Create
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
