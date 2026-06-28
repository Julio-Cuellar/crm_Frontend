import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../../../api/auth';
import { useAuthStore } from '../../../stores/authStore';
import { ROUTES } from '../../../router/routes';
import type {
  LoginRequest,
  RegisterRequest,
  VerifyEmailRequest,
  AcceptInvitationRequest,
} from '../../../types/auth';

const PENDING_CREDS_KEY = 'pending_register_creds';

function isOnboardingDone(tenantId: string): boolean {
  return localStorage.getItem(`onboarding_done_${tenantId}`) === 'true';
}

export function useLogin() {
  const setAuth = useAuthStore((s) => s.setAuth);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: LoginRequest) => authApi.login(data),
    onSuccess: async (tokens) => {
      localStorage.setItem('accessToken', tokens.accessToken);
      localStorage.setItem('refreshToken', tokens.refreshToken);
      const user = await authApi.me();
      // Populate ['me'] cache so AppShell never sees a stale error state
      queryClient.setQueryData(['me'], user);
      setAuth(user, tokens.accessToken, tokens.refreshToken);

      if (isOnboardingDone(user.tenantId)) {
        navigate(ROUTES.DASHBOARD);
      } else {
        navigate(ROUTES.ONBOARDING);
      }
    },
  });
}

export function useRegister() {
  const navigate = useNavigate();

  return useMutation({
    mutationFn: (data: RegisterRequest) => authApi.register(data),
    onSuccess: (_data, variables) => {
      // Guarda credenciales temporalmente para el auto-login post-verificación
      sessionStorage.setItem(
        PENDING_CREDS_KEY,
        JSON.stringify({ email: variables.email, password: variables.password }),
      );
      navigate(`${ROUTES.VERIFY_EMAIL}?email=${encodeURIComponent(variables.email)}`);
    },
  });
}

async function loginWithRetry(
  email: string,
  password: string,
  maxAttempts = 6,
  initialDelay = 2000,
  retryDelay = 1500,
) {
  await new Promise((r) => setTimeout(r, initialDelay));
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await authApi.login({ email, password });
    } catch {
      if (attempt === maxAttempts) throw new Error('Auto-login failed after retries');
      await new Promise((r) => setTimeout(r, retryDelay));
    }
  }
  throw new Error('Unreachable');
}

export function useVerifyEmail() {
  const setAuth = useAuthStore((s) => s.setAuth);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: VerifyEmailRequest) => authApi.verifyEmail(data),
    onSuccess: async () => {
      const raw = sessionStorage.getItem(PENDING_CREDS_KEY);
      if (!raw) {
        navigate(ROUTES.LOGIN);
        return;
      }

      const { email, password } = JSON.parse(raw) as { email: string; password: string };

      try {
        // Espera + reintentos para tolerar lag del consumer de RabbitMQ
        const tokens = await loginWithRetry(email, password);
        sessionStorage.removeItem(PENDING_CREDS_KEY);
        localStorage.setItem('accessToken', tokens.accessToken);
        localStorage.setItem('refreshToken', tokens.refreshToken);
        const user = await authApi.me();
        // Populate ['me'] cache so AppShell never sees a stale error state
        queryClient.setQueryData(['me'], user);
        setAuth(user, tokens.accessToken, tokens.refreshToken);
        navigate(ROUTES.ONBOARDING);
      } catch {
        // Auto-login agotó reintentos — el usuario ingresa manualmente
        sessionStorage.removeItem(PENDING_CREDS_KEY);
        navigate(ROUTES.LOGIN);
      }
    },
  });
}

export function useAcceptInvitation() {
  const setAuth = useAuthStore((s) => s.setAuth);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: AcceptInvitationRequest) => authApi.acceptInvitation(data),
    onSuccess: async (tokens) => {
      localStorage.setItem('accessToken', tokens.accessToken);
      localStorage.setItem('refreshToken', tokens.refreshToken);
      const user = await authApi.me();
      // Populate ['me'] cache so AppShell never sees a stale error state
      queryClient.setQueryData(['me'], user);
      setAuth(user, tokens.accessToken, tokens.refreshToken);
      navigate(ROUTES.DASHBOARD);
    },
  });
}
