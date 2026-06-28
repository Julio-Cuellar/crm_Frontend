import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../stores/authStore';
import { authApi } from '../api/auth';
import { Spinner } from '../components/ui/Spinner/Spinner';

export function AuthInitWrapper() {
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const setInitialized = useAuthStore((s) => s.setInitialized);
  const clearAuth = useAuthStore((s) => s.clearAuth);

  const { data, isSuccess, isError, isLoading } = useQuery({
    queryKey: ['me'],
    queryFn: authApi.me,
    enabled: !isInitialized && !user,
    retry: false,
  });

  useEffect(() => {
    if (isSuccess && data) {
      setUser(data);
      setInitialized(true);
    }
  }, [isSuccess, data, setUser, setInitialized]);

  useEffect(() => {
    if (isError) {
      clearAuth();
      setInitialized(true);
    }
  }, [isError, clearAuth, setInitialized]);

  if (!isInitialized && isLoading) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--color-bg)' }}>
        <Spinner size="lg" />
      </div>
    );
  }

  return <Outlet />;
}
