import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../../../stores/authStore';
import { useTenantStore } from '../../../stores/tenantStore';
import { tenantsApi } from '../../../api/tenants';
import { authApi } from '../../../api/auth';
import { Spinner } from '../../../components/ui/Spinner/Spinner';
import { ROUTES } from '../../../router/routes';
import { OnboardingLayout } from '../components/OnboardingLayout';
import { StepAccountType } from '../steps/StepAccountType';
import { StepMode } from '../steps/StepMode';
import { StepChannels } from '../steps/StepChannels';
import { StepConfigure } from '../steps/StepConfigure';
import { StepTeam } from '../steps/StepTeam';
import { StepDone } from '../steps/StepDone';
import type { TenantMode, TenantAccountType } from '../../../types/tenant';

export interface OnboardingState {
  accountType: TenantAccountType;
  mode: TenantMode;
  tenantName: string;
  slug: string;
  timezone: string;
}

const ALL_STEPS = [
  { id: 'tipo', label: 'Tipo' },
  { id: 'modo', label: 'Modo' },
  { id: 'canales', label: 'Canales' },
  { id: 'configurar', label: 'Configurar' },
  { id: 'equipo', label: 'Equipo' },
  { id: 'listo', label: 'Listo' },
];

export function OnboardingPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const setTenant = useTenantStore((s) => s.setTenant);

  // 1. Cargar perfil del usuario si no está en el store (ej. tras refresh)
  const { data: meData, isLoading: isLoadingUser, isError: isUserError } = useQuery({
    queryKey: ['me'],
    queryFn: authApi.me,
    enabled: !user,
    retry: false,
  });

  useEffect(() => {
    if (meData) setUser(meData);
  }, [meData, setUser]);

  useEffect(() => {
    if (isUserError) {
      clearAuth();
      navigate(ROUTES.LOGIN, { replace: true });
    }
  }, [isUserError, clearAuth, navigate]);

  const [step, setStep] = useState(0);

  // 2. Sincronizar el paso actual con localStorage para persistencia
  useEffect(() => {
    if (user?.tenantId) {
      const saved = localStorage.getItem(`onboarding_step_${user.tenantId}`);
      if (saved) {
        setStep(parseInt(saved, 10));
      }
    }
  }, [user]);

  useEffect(() => {
    if (user?.tenantId) {
      localStorage.setItem(`onboarding_step_${user.tenantId}`, step.toString());
    }
  }, [step, user]);

  const [state, setState] = useState<OnboardingState>({
    accountType: 'INDIVIDUAL',
    mode: 'SERVICES',
    tenantName: '',
    slug: '',
    timezone: 'America/Argentina/Buenos_Aires',
  });

  const { data: tenant } = useQuery({
    queryKey: ['tenant', user?.tenantId],
    queryFn: () => tenantsApi.get(user!.tenantId),
    enabled: !!user?.tenantId,
    staleTime: 1000 * 60 * 10,
  });

  useEffect(() => {
    if (!tenant) return;
    setTenant(tenant);
    setState((prev) => ({
      ...prev,
      tenantName: tenant.name,
      slug: tenant.slug,
      timezone: tenant.timezone,
      mode: tenant.mode,
      accountType: tenant.accountType,
    }));
  }, [tenant, setTenant]);

  const steps = state.accountType === 'INDIVIDUAL'
    ? ALL_STEPS.filter((s) => s.id !== 'equipo')
    : ALL_STEPS;

  function next() {
    setStep((s) => Math.min(s + 1, steps.length - 1));
  }

  function prev() {
    setStep((s) => Math.max(s - 1, 0));
  }

  function skip() {
    if (user?.tenantId) {
      localStorage.setItem(`onboarding_done_${user.tenantId}`, 'true');
      localStorage.removeItem(`onboarding_step_${user.tenantId}`);
    }
    navigate(ROUTES.DASHBOARD);
  }

  function finish() {
    if (user?.tenantId) {
      localStorage.setItem(`onboarding_done_${user.tenantId}`, 'true');
      localStorage.removeItem(`onboarding_step_${user.tenantId}`);
    }
    navigate(ROUTES.DASHBOARD);
  }

  const stepProps = { state, setState, onNext: next, onSkip: skip };

  if (isLoadingUser || (!user && !isUserError)) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--color-bg)' }}>
        <Spinner size="lg" />
      </div>
    );
  }

  const currentStepId = steps[step]?.id;

  return (
    <OnboardingLayout steps={steps} currentStep={step} onSkip={skip} onPrev={step > 0 ? prev : undefined}>
      {currentStepId === 'tipo'      && <StepAccountType {...stepProps} />}
      {currentStepId === 'modo'      && <StepMode {...stepProps} />}
      {currentStepId === 'canales'   && <StepChannels {...stepProps} />}
      {currentStepId === 'configurar'&& <StepConfigure {...stepProps} />}
      {currentStepId === 'equipo'    && <StepTeam {...stepProps} />}
      {currentStepId === 'listo'     && <StepDone onFinish={finish} tenantName={state.tenantName} mode={state.mode} />}
    </OnboardingLayout>
  );
}
