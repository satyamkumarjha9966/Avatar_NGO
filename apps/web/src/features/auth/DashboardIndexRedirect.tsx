import { Navigate } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthContext';
import { getDefaultDashboardPath } from '@/config/navigation';

export function DashboardIndexRedirect() {
  const { user, hasPermission, hasAnyRole } = useAuth();
  const path = getDefaultDashboardPath({ user, hasPermission, hasAnyRole });
  if (path === '/') return <Navigate to="/" replace />;
  const relative = path.replace(/^\/dashboard\/?/, '');
  return <Navigate to={relative || '.'} replace />;
}
