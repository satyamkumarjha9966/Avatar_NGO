import { useState } from 'react';
import {
  Box, Typography, Card, CardContent, Table, TableBody, TableCell, TableHead, TableRow,
  Chip, Button, Tabs, Tab, Alert, Dialog, DialogTitle, DialogContent, DialogActions, TextField,
} from '@mui/material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  fetchMeetings,
  fetchMeetingById,
  createMeeting,
  createAgendaItem,
  createDecision,
  fetchGovernanceDocuments,
  createGovernanceDocument,
  formatMeetingDate,
} from '@/services/meetings';
import { useAuth } from '@/features/auth/AuthContext';

const statusColor: Record<string, 'default' | 'warning' | 'success' | 'error' | 'info'> = {
  scheduled: 'info',
  in_progress: 'warning',
  completed: 'success',
  cancelled: 'error',
  approved: 'success',
  deferred: 'warning',
  rejected: 'error',
};

export function MeetingsAdminPage() {
  const { hasPermission } = useAuth();
  const canCreateMeeting = hasPermission('meetings.create');
  const canManageDocuments = hasPermission('meetings.manage_documents');
  const queryClient = useQueryClient();
  const [tab, setTab] = useState(0);
  const [selectedMeetingId, setSelectedMeetingId] = useState<string | null>(null);
  const [showMeetingDialog, setShowMeetingDialog] = useState(false);
  const [showAgendaDialog, setShowAgendaDialog] = useState(false);
  const [showDocumentDialog, setShowDocumentDialog] = useState(false);
  const [meetingForm, setMeetingForm] = useState({ title: '', date: '', location: '', description: '' });
  const [agendaForm, setAgendaForm] = useState({ title: '', presenter: '', durationMinutes: '' });
  const [documentForm, setDocumentForm] = useState({ title: '', documentType: '', fileName: '' });

  const { data: meetings, isLoading: meetingsLoading } = useQuery({
    queryKey: ['admin-meetings'],
    queryFn: fetchMeetings,
  });

  const { data: meetingDetail, isLoading: detailLoading } = useQuery({
    queryKey: ['admin-meeting-detail', selectedMeetingId],
    queryFn: () => fetchMeetingById(selectedMeetingId!),
    enabled: !!selectedMeetingId,
  });

  const { data: documents, isLoading: documentsLoading } = useQuery({
    queryKey: ['governance-documents'],
    queryFn: fetchGovernanceDocuments,
  });

  const createMeetingMutation = useMutation({
    mutationFn: createMeeting,
    onSuccess: () => {
      setShowMeetingDialog(false);
      setMeetingForm({ title: '', date: '', location: '', description: '' });
      queryClient.invalidateQueries({ queryKey: ['admin-meetings'] });
    },
  });

  const createAgendaMutation = useMutation({
    mutationFn: ({ meetingId, ...input }: { meetingId: string; title: string; presenter?: string; durationMinutes?: number }) =>
      createAgendaItem(meetingId, input),
    onSuccess: () => {
      setShowAgendaDialog(false);
      setAgendaForm({ title: '', presenter: '', durationMinutes: '' });
      queryClient.invalidateQueries({ queryKey: ['admin-meeting-detail', selectedMeetingId] });
    },
  });

  const createDocumentMutation = useMutation({
    mutationFn: createGovernanceDocument,
    onSuccess: () => {
      setShowDocumentDialog(false);
      setDocumentForm({ title: '', documentType: '', fileName: '' });
      queryClient.invalidateQueries({ queryKey: ['governance-documents'] });
    },
  });

  const recordDecisionMutation = useMutation({
    mutationFn: ({ meetingId, title }: { meetingId: string; title: string }) =>
      createDecision(meetingId, { title, status: 'approved' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-meeting-detail', selectedMeetingId] }),
  });

  return (
    <Box>
      <Typography variant="h4" gutterBottom>Meetings & Governance</Typography>
      <Typography color="text.secondary" paragraph>
        Manage board meetings, agendas, decisions, and governance documents.
      </Typography>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
        <Tab label="Meetings" />
        <Tab label="Governance Documents" />
      </Tabs>

      {tab === 0 && (
        <Box sx={{ display: 'flex', gap: 3, flexDirection: { xs: 'column', md: 'row' } }}>
          <Card sx={{ flex: 1 }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                <Typography variant="h6">Meetings</Typography>
                {canCreateMeeting && (
                  <Button variant="contained" onClick={() => setShowMeetingDialog(true)}>Schedule Meeting</Button>
                )}
              </Box>
              {meetingsLoading ? (
                <Typography>Loading...</Typography>
              ) : !meetings?.length ? (
                <Alert severity="info">No meetings scheduled yet.</Alert>
              ) : (
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Title</TableCell>
                      <TableCell>Date</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Restricted</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {meetings.map((m) => (
                      <TableRow
                        key={m.id}
                        hover
                        selected={selectedMeetingId === m.id}
                        sx={{ cursor: 'pointer' }}
                        onClick={() => setSelectedMeetingId(m.id)}
                      >
                        <TableCell>{m.title}</TableCell>
                        <TableCell>{formatMeetingDate(m.date)}</TableCell>
                        <TableCell><Chip label={m.status} size="small" color={statusColor[m.status] ?? 'default'} /></TableCell>
                        <TableCell>{m.isRestricted ? 'Yes' : 'No'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <Card sx={{ flex: 1 }}>
            <CardContent>
              {!selectedMeetingId ? (
                <Alert severity="info">Select a meeting to view details.</Alert>
              ) : detailLoading ? (
                <Typography>Loading details...</Typography>
              ) : meetingDetail ? (
                <>
                  <Typography variant="h6" gutterBottom>{meetingDetail.title}</Typography>
                  <Typography color="text.secondary" paragraph>
                    {meetingDetail.location ?? 'No location'} · {formatMeetingDate(meetingDetail.date)}
                  </Typography>
                  {meetingDetail.description && (
                    <Typography paragraph>{meetingDetail.description}</Typography>
                  )}

                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 2, mb: 1 }}>
                    <Typography variant="subtitle1">Agenda</Typography>
                    {canCreateMeeting && (
                      <Button size="small" onClick={() => setShowAgendaDialog(true)}>Add Item</Button>
                    )}
                  </Box>
                  {!meetingDetail.agenda.length ? (
                    <Typography color="text.secondary" variant="body2">No agenda items.</Typography>
                  ) : (
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>#</TableCell>
                          <TableCell>Item</TableCell>
                          <TableCell>Presenter</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {meetingDetail.agenda.map((a) => (
                          <TableRow key={a.id}>
                            <TableCell>{a.sortOrder + 1}</TableCell>
                            <TableCell>{a.title}</TableCell>
                            <TableCell>{a.presenter ?? '—'}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}

                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 3, mb: 1 }}>
                    <Typography variant="subtitle1">Decisions</Typography>
                    {canCreateMeeting && (
                      <Button
                        size="small"
                        onClick={() => {
                          const title = window.prompt('Decision title');
                          if (title) recordDecisionMutation.mutate({ meetingId: selectedMeetingId, title });
                        }}
                      >
                        Record Decision
                      </Button>
                    )}
                  </Box>
                  {!meetingDetail.decisions.length ? (
                    <Typography color="text.secondary" variant="body2">No decisions recorded.</Typography>
                  ) : (
                    meetingDetail.decisions.map((d) => (
                      <Box key={d.id} sx={{ mb: 1 }}>
                        <Chip label={d.status} size="small" color={statusColor[d.status] ?? 'default'} sx={{ mr: 1 }} />
                        {d.title}
                      </Box>
                    ))
                  )}

                  {meetingDetail.actionItems.length > 0 && (
                    <>
                      <Typography variant="subtitle1" sx={{ mt: 3, mb: 1 }}>Action Items</Typography>
                      {meetingDetail.actionItems.map((a) => (
                        <Box key={a.id} sx={{ mb: 1 }}>
                          <Chip label={a.status} size="small" sx={{ mr: 1 }} />
                          {a.title}
                          {a.assignedTo && <Typography variant="caption" color="text.secondary"> — {a.assignedTo}</Typography>}
                        </Box>
                      ))}
                    </>
                  )}
                </>
              ) : null}
            </CardContent>
          </Card>
        </Box>
      )}

      {tab === 1 && (
        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
              <Typography variant="h6">Governance Documents</Typography>
              {canManageDocuments && (
                <Button variant="contained" onClick={() => setShowDocumentDialog(true)}>Add Document</Button>
              )}
            </Box>
            {documentsLoading ? (
              <Typography>Loading...</Typography>
            ) : !documents?.length ? (
              <Alert severity="info">No governance documents uploaded yet.</Alert>
            ) : (
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Title</TableCell>
                    <TableCell>Type</TableCell>
                    <TableCell>File</TableCell>
                    <TableCell>Restricted</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {documents.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell>{d.title}</TableCell>
                      <TableCell>{d.documentType}</TableCell>
                      <TableCell>{d.fileName ?? '—'}</TableCell>
                      <TableCell>{d.isRestricted ? 'Yes' : 'No'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      <Dialog open={showMeetingDialog} onClose={() => setShowMeetingDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Schedule Meeting</DialogTitle>
        <DialogContent>
          <TextField label="Title" fullWidth value={meetingForm.title} onChange={(e) => setMeetingForm({ ...meetingForm, title: e.target.value })} sx={{ mt: 1, mb: 2 }} />
          <TextField label="Date & Time" type="datetime-local" fullWidth InputLabelProps={{ shrink: true }} value={meetingForm.date} onChange={(e) => setMeetingForm({ ...meetingForm, date: e.target.value })} sx={{ mb: 2 }} />
          <TextField label="Location" fullWidth value={meetingForm.location} onChange={(e) => setMeetingForm({ ...meetingForm, location: e.target.value })} sx={{ mb: 2 }} />
          <TextField label="Description" fullWidth multiline rows={3} value={meetingForm.description} onChange={(e) => setMeetingForm({ ...meetingForm, description: e.target.value })} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowMeetingDialog(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!meetingForm.title || !meetingForm.date}
            onClick={() => createMeetingMutation.mutate({
              title: meetingForm.title,
              date: new Date(meetingForm.date).toISOString(),
              location: meetingForm.location || undefined,
              description: meetingForm.description || undefined,
            })}
          >
            Create
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={showAgendaDialog} onClose={() => setShowAgendaDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add Agenda Item</DialogTitle>
        <DialogContent>
          <TextField label="Title" fullWidth value={agendaForm.title} onChange={(e) => setAgendaForm({ ...agendaForm, title: e.target.value })} sx={{ mt: 1, mb: 2 }} />
          <TextField label="Presenter" fullWidth value={agendaForm.presenter} onChange={(e) => setAgendaForm({ ...agendaForm, presenter: e.target.value })} sx={{ mb: 2 }} />
          <TextField label="Duration (minutes)" type="number" fullWidth value={agendaForm.durationMinutes} onChange={(e) => setAgendaForm({ ...agendaForm, durationMinutes: e.target.value })} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowAgendaDialog(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!agendaForm.title || !selectedMeetingId}
            onClick={() => createAgendaMutation.mutate({
              meetingId: selectedMeetingId!,
              title: agendaForm.title,
              presenter: agendaForm.presenter || undefined,
              durationMinutes: agendaForm.durationMinutes ? Number(agendaForm.durationMinutes) : undefined,
            })}
          >
            Add
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={showDocumentDialog} onClose={() => setShowDocumentDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add Governance Document</DialogTitle>
        <DialogContent>
          <TextField label="Title" fullWidth value={documentForm.title} onChange={(e) => setDocumentForm({ ...documentForm, title: e.target.value })} sx={{ mt: 1, mb: 2 }} />
          <TextField label="Document Type" fullWidth value={documentForm.documentType} onChange={(e) => setDocumentForm({ ...documentForm, documentType: e.target.value })} sx={{ mb: 2 }} placeholder="e.g. policy, charter, minutes" />
          <TextField label="File Name" fullWidth value={documentForm.fileName} onChange={(e) => setDocumentForm({ ...documentForm, fileName: e.target.value })} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowDocumentDialog(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!documentForm.title || !documentForm.documentType}
            onClick={() => createDocumentMutation.mutate({
              title: documentForm.title,
              documentType: documentForm.documentType,
              fileName: documentForm.fileName || undefined,
            })}
          >
            Add
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
