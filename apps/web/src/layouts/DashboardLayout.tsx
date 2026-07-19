import { Box, Container } from '@mui/material';
import { Outlet } from 'react-router-dom';
import { AppNav } from '@/components/AppNav';
import { DashboardSubNav } from '@/components/DashboardSubNav';

export function DashboardLayout() {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <AppNav />
      <DashboardSubNav />
      <Container maxWidth="lg" sx={{ py: 4, flexGrow: 1 }} component="main">
        <Outlet />
      </Container>
    </Box>
  );
}
