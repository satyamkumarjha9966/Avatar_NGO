import { Link as RouterLink, useLocation } from 'react-router-dom';
import { Box, Button, Container } from '@mui/material';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/features/auth/AuthContext';
import { getVisibleDashboardNav, type NavItem } from '@/config/navigation';

function navLabel(item: NavItem, t: TFunction): string {
  return item.labelKey ? t(item.labelKey, { defaultValue: item.label }) : item.label;
}

export function DashboardSubNav() {
  const { t } = useTranslation();
  const location = useLocation();
  const { user, hasPermission, hasAnyRole } = useAuth();
  const items = getVisibleDashboardNav({ user, hasPermission, hasAnyRole });

  if (items.length === 0) return null;

  return (
    <Box component="nav" aria-label="Dashboard navigation" sx={{ bgcolor: 'grey.50', borderBottom: 1, borderColor: 'divider' }}>
      <Container maxWidth="lg" sx={{ display: 'flex', gap: 0.5, py: 1, overflowX: 'auto' }}>
        {items.map((item) => {
          const active = location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
          return (
            <Button
              key={item.path}
              component={RouterLink}
              to={item.path}
              size="small"
              variant={active ? 'contained' : 'text'}
              sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}
            >
              {navLabel(item, t)}
            </Button>
          );
        })}
      </Container>
    </Box>
  );
}
