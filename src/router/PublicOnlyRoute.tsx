import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { ROUTES } from './routes';

function isOnboardingDone(tenantId: string): boolean {
  return localStorage.getItem(`onboarding_done_${tenantId}`) === 'true';
}

export function PublicOnlyRoute() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);

  if (isAuthenticated) {
    if (user && !isOnboardingDone(user.tenantId)) {
      return <Navigate to={ROUTES.ONBOARDING} replace />;
    }
    return <Navigate to={ROUTES.DASHBOARD} replace />;
  }

  return <Outlet />;
}
