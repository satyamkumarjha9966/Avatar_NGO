import { useState } from 'react';
import {
  Box, Typography, Card, CardContent, Table, TableBody, TableCell, TableHead, TableRow,
  TextField, Button, Stack, LinearProgress, Alert, TablePagination, Chip,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { fetchAuditLogs, type AuditLogFilters } from '@/services/audit';

export function AuditDashboardPage() {
  const [filters, setFilters] = useState<AuditLogFilters>({ page: 1, limit: 20 });
  const [appliedFilters, setAppliedFilters] = useState<AuditLogFilters>({ page: 1, limit: 20 });

  const { data, isLoading, isError } = useQuery({
    queryKey: ['audit-logs', appliedFilters],
    queryFn: () => fetchAuditLogs(appliedFilters),
  });

  const handleApply = () => {
    setAppliedFilters({ ...filters, page: 1 });
  };

  const handlePageChange = (_: unknown, page: number) => {
    setAppliedFilters((f) => ({ ...f, page: page + 1 }));
  };

  const handleRowsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAppliedFilters((f) => ({ ...f, limit: parseInt(e.target.value, 10), page: 1 }));
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>Audit Dashboard</Typography>
      <Typography color="text.secondary" paragraph>
        Review system activity logs for compliance and security monitoring.
      </Typography>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="flex-end" flexWrap="wrap" useFlexGap>
            <TextField
              label="Action"
              size="small"
              value={filters.action ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, action: e.target.value || undefined }))}
            />
            <TextField
              label="Entity Type"
              size="small"
              value={filters.entityType ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, entityType: e.target.value || undefined }))}
            />
            <TextField
              label="Actor Email"
              size="small"
              value={filters.actorEmail ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, actorEmail: e.target.value || undefined }))}
            />
            <TextField
              label="From Date"
              type="date"
              size="small"
              InputLabelProps={{ shrink: true }}
              value={filters.dateFrom?.slice(0, 10) ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, dateFrom: e.target.value || undefined }))}
            />
            <TextField
              label="To Date"
              type="date"
              size="small"
              InputLabelProps={{ shrink: true }}
              value={filters.dateTo?.slice(0, 10) ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, dateTo: e.target.value || undefined }))}
            />
            <Button variant="contained" onClick={handleApply}>Search</Button>
          </Stack>
        </CardContent>
      </Card>

      {isLoading && <LinearProgress />}
      {isError && <Alert severity="error">Failed to load audit logs.</Alert>}

      {data && (
        <Card>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Timestamp</TableCell>
                <TableCell>Actor</TableCell>
                <TableCell>Action</TableCell>
                <TableCell>Entity</TableCell>
                <TableCell>Summary</TableCell>
                <TableCell>IP</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data.items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center">No audit logs found.</TableCell>
                </TableRow>
              ) : (
                data.items.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell>{new Date(log.createdAt).toLocaleString('en-IN')}</TableCell>
                    <TableCell>{log.actorEmail ?? '—'}</TableCell>
                    <TableCell><Chip label={log.action} size="small" variant="outlined" /></TableCell>
                    <TableCell>{log.entityType}{log.entityId ? ` #${log.entityId.slice(-6)}` : ''}</TableCell>
                    <TableCell>{log.afterSummary ?? log.beforeSummary ?? '—'}</TableCell>
                    <TableCell>{log.ipAddress ?? '—'}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <TablePagination
            component="div"
            count={Number(data.meta?.total ?? 0)}
            page={(appliedFilters.page ?? 1) - 1}
            onPageChange={handlePageChange}
            rowsPerPage={appliedFilters.limit ?? 20}
            onRowsPerPageChange={handleRowsChange}
            rowsPerPageOptions={[10, 20, 50]}
          />
        </Card>
      )}
    </Box>
  );
}
