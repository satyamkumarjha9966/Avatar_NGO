import { useState } from 'react';
import {
  Box, Typography, Card, CardContent, Tabs, Tab, Grid, Chip, Table, TableBody,
  TableCell, TableHead, TableRow, Alert, Button, LinearProgress,
} from '@mui/material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import {
  fetchFinanceOverview, fetchExpenses, fetchBudgets, fetchGrants,
  approveExpense, markExpensePaid, formatAmount,
} from '@/services/finance';
import { useAuth } from '@/features/auth/AuthContext';

function TabPanel({ children, value, index }: { children: React.ReactNode; value: number; index: number }) {
  if (value !== index) return null;
  return <Box sx={{ pt: 3 }}>{children}</Box>;
}

const statusColor: Record<string, 'default' | 'warning' | 'success' | 'error' | 'info'> = {
  draft: 'default',
  submitted: 'warning',
  approved: 'info',
  rejected: 'error',
  paid: 'success',
  active: 'success',
  pending: 'warning',
  completed: 'default',
  closed: 'default',
};

export function FinanceDashboardPage() {
  const { hasPermission } = useAuth();
  const canApproveExpenses = hasPermission('expenses.approve');
  const [tab, setTab] = useState(0);
  const queryClient = useQueryClient();

  const { data: overview, isLoading: overviewLoading } = useQuery({
    queryKey: ['finance-overview'],
    queryFn: fetchFinanceOverview,
  });

  const { data: expenses, isLoading: expensesLoading } = useQuery({
    queryKey: ['finance-expenses'],
    queryFn: fetchExpenses,
  });

  const { data: budgets, isLoading: budgetsLoading } = useQuery({
    queryKey: ['finance-budgets'],
    queryFn: fetchBudgets,
  });

  const { data: grants, isLoading: grantsLoading } = useQuery({
    queryKey: ['finance-grants'],
    queryFn: fetchGrants,
  });

  const approveMutation = useMutation({
    mutationFn: approveExpense,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['finance-expenses'] }),
  });

  const paidMutation = useMutation({
    mutationFn: markExpensePaid,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finance-expenses'] });
      queryClient.invalidateQueries({ queryKey: ['finance-overview'] });
    },
  });

  const chartData = (overview?.monthlyExpenses ?? []).map((m) => ({
    month: m.month,
    amount: m.amountPaise / 100,
  }));

  const categoryData = (overview?.expensesByCategory ?? []).map((c) => ({
    category: c.category,
    amount: c.amountPaise / 100,
  }));

  return (
    <Box>
      <Typography variant="h4" gutterBottom>Finance Dashboard</Typography>
      <Typography color="text.secondary" paragraph>
        Manage funds, expenses, budgets, and grants.
      </Typography>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tab label="Overview" />
        <Tab label="Expenses" />
        <Tab label="Budgets" />
        <Tab label="Grants" />
      </Tabs>

      <TabPanel value={tab} index={0}>
        {overviewLoading ? (
          <LinearProgress />
        ) : overview ? (
          <Grid container spacing={3}>
            <Grid item xs={12} sm={6} md={3}>
              <Card><CardContent>
                <Typography color="text.secondary" variant="body2">Fund Balance</Typography>
                <Typography variant="h5">{formatAmount(overview.totalFundBalancePaise)}</Typography>
              </CardContent></Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card><CardContent>
                <Typography color="text.secondary" variant="body2">Account Balance</Typography>
                <Typography variant="h5">{formatAmount(overview.totalAccountBalancePaise)}</Typography>
              </CardContent></Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card><CardContent>
                <Typography color="text.secondary" variant="body2">Pending Expenses</Typography>
                <Typography variant="h5">{overview.pendingExpensesCount}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {formatAmount(overview.pendingExpensesAmountPaise)}
                </Typography>
              </CardContent></Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card><CardContent>
                <Typography color="text.secondary" variant="body2">Active Grants</Typography>
                <Typography variant="h5">{overview.activeGrantsCount}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {formatAmount(overview.totalGrantAmountPaise)}
                </Typography>
              </CardContent></Card>
            </Grid>

            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>Monthly Expenses</Typography>
                  {chartData.length ? (
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="month" fontSize={12} />
                        <YAxis fontSize={12} />
                        <Tooltip formatter={(v: number) => [`₹${v.toLocaleString('en-IN')}`, 'Amount']} />
                        <Bar dataKey="amount" fill="#1976d2" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <Alert severity="info">No paid expenses recorded yet.</Alert>
                  )}
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>Expenses by Category</Typography>
                  {categoryData.length ? (
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={categoryData} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" fontSize={12} />
                        <YAxis type="category" dataKey="category" width={100} fontSize={12} />
                        <Tooltip formatter={(v: number) => [`₹${v.toLocaleString('en-IN')}`, 'Amount']} />
                        <Bar dataKey="amount" fill="#2e7d32" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <Alert severity="info">No expense categories to display.</Alert>
                  )}
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>Budget Utilization</Typography>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Allocated: {formatAmount(overview.totalBudgetAllocatedPaise)} ·
                    Spent: {formatAmount(overview.totalBudgetSpentPaise)}
                  </Typography>
                  {overview.totalBudgetAllocatedPaise > 0 && (
                    <LinearProgress
                      variant="determinate"
                      value={Math.min(100, (overview.totalBudgetSpentPaise / overview.totalBudgetAllocatedPaise) * 100)}
                      sx={{ height: 10, borderRadius: 5 }}
                    />
                  )}
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        ) : (
          <Alert severity="error">Failed to load overview.</Alert>
        )}
      </TabPanel>

      <TabPanel value={tab} index={1}>
        <Card>
          <CardContent>
            {expensesLoading ? (
              <Typography>Loading...</Typography>
            ) : !expenses?.length ? (
              <Alert severity="info">No expenses recorded yet.</Alert>
            ) : (
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Expense #</TableCell>
                    <TableCell>Title</TableCell>
                    <TableCell>Category</TableCell>
                    <TableCell>Amount</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {expenses.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell>{e.expenseNumber}</TableCell>
                      <TableCell>{e.title}</TableCell>
                      <TableCell>{e.category}</TableCell>
                      <TableCell>{formatAmount(e.amountPaise)}</TableCell>
                      <TableCell><Chip label={e.status} size="small" color={statusColor[e.status] ?? 'default'} /></TableCell>
                      <TableCell align="right">
                        {canApproveExpenses && e.status === 'submitted' && (
                          <Button size="small" onClick={() => approveMutation.mutate(e.id)} disabled={approveMutation.isPending}>
                            Approve
                          </Button>
                        )}
                        {canApproveExpenses && e.status === 'approved' && (
                          <Button size="small" color="success" onClick={() => paidMutation.mutate(e.id)} disabled={paidMutation.isPending}>
                            Mark Paid
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </TabPanel>

      <TabPanel value={tab} index={2}>
        <Card>
          <CardContent>
            {budgetsLoading ? (
              <Typography>Loading...</Typography>
            ) : !budgets?.length ? (
              <Alert severity="info">No budgets created yet.</Alert>
            ) : (
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Name</TableCell>
                    <TableCell>Category</TableCell>
                    <TableCell>Allocated</TableCell>
                    <TableCell>Spent</TableCell>
                    <TableCell>Utilization</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {budgets.map((b) => {
                    const pct = b.allocatedAmountPaise > 0
                      ? Math.round((b.spentAmountPaise / b.allocatedAmountPaise) * 100)
                      : 0;
                    return (
                      <TableRow key={b.id}>
                        <TableCell>{b.name}</TableCell>
                        <TableCell>{b.category}</TableCell>
                        <TableCell>{formatAmount(b.allocatedAmountPaise)}</TableCell>
                        <TableCell>{formatAmount(b.spentAmountPaise)}</TableCell>
                        <TableCell>{pct}%</TableCell>
                        <TableCell><Chip label={b.status} size="small" color={statusColor[b.status] ?? 'default'} /></TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </TabPanel>

      <TabPanel value={tab} index={3}>
        <Card>
          <CardContent>
            {grantsLoading ? (
              <Typography>Loading...</Typography>
            ) : !grants?.length ? (
              <Alert severity="info">No grants recorded yet.</Alert>
            ) : (
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Grant #</TableCell>
                    <TableCell>Name</TableCell>
                    <TableCell>Donor</TableCell>
                    <TableCell>Amount</TableCell>
                    <TableCell>Received</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {grants.map((g) => (
                    <TableRow key={g.id}>
                      <TableCell>{g.grantNumber}</TableCell>
                      <TableCell>{g.name}</TableCell>
                      <TableCell>{g.donorOrganization}</TableCell>
                      <TableCell>{formatAmount(g.amountPaise)}</TableCell>
                      <TableCell>{formatAmount(g.receivedAmountPaise)}</TableCell>
                      <TableCell><Chip label={g.status} size="small" color={statusColor[g.status] ?? 'default'} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </TabPanel>
    </Box>
  );
}
