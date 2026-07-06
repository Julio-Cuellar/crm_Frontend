import { useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Sidebar } from '../Sidebar/Sidebar';
import { useAuthStore } from '../../../stores/authStore';
import { useTenantStore } from '../../../stores/tenantStore';
import { tenantsApi } from '../../../api/tenants';
import { authApi } from '../../../api/auth';
import { useCustomerPipelineRealtimeSync } from '../../../features/customers/hooks/useCustomerPipelineRealtimeSync';
import { Spinner } from '../../ui/Spinner/Spinner';
import { ROUTES } from '../../../router/routes';
import styles from './AppShell.module.css';

export function AppShell() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const setTenant = useTenantStore((s) => s.setTenant);

  useCustomerPipelineRealtimeSync();

  const { data: meData, isLoading: isLoadingUser, isError: isUserError } = useQuery({
    queryKey: ['me'],
    queryFn: authApi.me,
    enabled: !user,
    retry: false,
  });

  const { data: tenantData, isLoading: isLoadingTenant } = useQuery({
    queryKey: ['tenant', user?.tenantId],
    queryFn: () => tenantsApi.get(user!.tenantId),
    enabled: !!user?.tenantId,
    staleTime: 1000 * 60 * 10,
  });

  useEffect(() => {
    if (meData) setUser(meData);
  }, [meData, setUser]);

  useEffect(() => {
    if (tenantData) setTenant(tenantData);
  }, [tenantData, setTenant]);

  useEffect(() => {
    if (user && localStorage.getItem(`onboarding_done_${user.tenantId}`) !== 'true') {
      navigate(ROUTES.ONBOARDING, { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => {
    // Only clear auth on error if there's no user already in the store.
    // A stale error from a previous failed validation (e.g. backend restart)
    // must not override a freshly authenticated session.
    if (isUserError && !user) {
      clearAuth();
      navigate(ROUTES.LOGIN, { replace: true });
    }
  }, [isUserError, user, clearAuth, navigate]);

  const isLoading = isLoadingUser || (!!user && isLoadingTenant);

  if (isLoading) {
    return (
      <div className={styles.loadingScreen}>
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className={styles.shell}>
      <Sidebar />
      <main className={styles.content}>
        <Outlet />
      </main>
    </div>
  );
}
