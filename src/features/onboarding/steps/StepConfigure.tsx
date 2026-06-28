import { useMutation } from '@tanstack/react-query';
import { useAuthStore } from '../../../stores/authStore';
import { useTenantStore } from '../../../stores/tenantStore';
import { tenantsApi } from '../../../api/tenants';
import { Input } from '../../../components/ui/Input/Input';
import { Button } from '../../../components/ui/Button/Button';
import type { OnboardingState } from '../pages/OnboardingPage';
import styles from './StepGeneric.module.css';

interface Props {
  state: OnboardingState;
  setState: React.Dispatch<React.SetStateAction<OnboardingState>>;
  onNext: () => void;
  onSkip: () => void;
}

export function StepConfigure({ state, setState, onNext }: Props) {
  const user = useAuthStore((s) => s.user);
  const tenant = useTenantStore((s) => s.tenant);
  const setTenant = useTenantStore((s) => s.setTenant);

  const saveMutation = useMutation({
    mutationFn: () =>
      tenantsApi.update(user!.tenantId, {
        name: state.tenantName,
        slug: state.slug,
        timezone: state.timezone,
        locale: tenant?.locale ?? 'es',
        phoneNumberId: tenant?.phoneNumberId,
        mode: state.mode,
        accountType: state.accountType,
      }),
    onSuccess: (updated) => {
      setTenant(updated);
      onNext();
    },
  });

  return (
    <div className={styles.container}>
      <div className={styles.stepIndicator}>Paso 3 de 4</div>
      <h1 className={styles.title}>Configurá tu negocio</h1>
      <p className={styles.subtitle}>
        Estos datos se usan en comunicaciones con tus clientes y en el sistema.
      </p>

      <div className={styles.progressBar}>
        <div className={styles.progressFill} style={{ width: '75%' }} />
      </div>

      <div className={styles.fields}>
        <Input
          label="Nombre del negocio"
          type="text"
          value={state.tenantName}
          onChange={(e) => setState((prev) => ({ ...prev, tenantName: e.target.value }))}
          required
        />
        <Input
          label="Identificador único (slug)"
          type="text"
          value={state.slug}
          onChange={(e) =>
            setState((prev) => ({
              ...prev,
              slug: e.target.value.toLowerCase().replace(/\s+/g, '-'),
            }))
          }
          hint="Solo letras, números y guiones"
          required
        />
        <Input
          label="Zona horaria"
          type="text"
          value={state.timezone}
          onChange={(e) => setState((prev) => ({ ...prev, timezone: e.target.value }))}
          hint="Ej: America/Argentina/Buenos_Aires"
        />
      </div>

      <div className={styles.footer}>
        <Button size="lg" loading={saveMutation.isPending} onClick={() => saveMutation.mutate()}>
          Continuar →
        </Button>
      </div>
    </div>
  );
}
