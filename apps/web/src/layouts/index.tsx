import { Box } from '@mui/material';
import { Outlet } from 'react-router-dom';
import { AppNav } from '@/components/AppNav';
import { PublicFooter } from './PublicLayout';

export function PublicLayout() {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <AppNav />
      <Box component="main" sx={{ flexGrow: 1 }}>
        <Outlet />
      </Box>
      <PublicFooter />
    </Box>
  );
}
