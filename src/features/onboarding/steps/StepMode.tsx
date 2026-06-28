import { useMutation } from '@tanstack/react-query';
import { useAuthStore } from '../../../stores/authStore';
import { tenantsApi } from '../../../api/tenants';
import { useTenantStore } from '../../../stores/tenantStore';
import { Button } from '../../../components/ui/Button/Button';
import type { OnboardingState } from '../pages/OnboardingPage';
import type { TenantMode } from '../../../types/tenant';
import styles from './StepMode.module.css';

interface Props {
  state: OnboardingState;
  setState: React.Dispatch<React.SetStateAction<OnboardingState>>;
  onNext: () => void;
}

const MODES: { value: TenantMode; icon: string; title: string; desc: string; features: string[] }[] = [
  {
    value: 'SERVICES',
    icon: '🏥',
    title: 'Negocio de servicios',
    desc: 'Gestionás citas, turnos y reservas. Tus clientes agendan a través del bot.',
    features: ['Agenda y calendario', 'Recordatorios automáticos', 'Bot agenda turnos'],
  },
  {
    value: 'SALES',
    icon: '💼',
    title: 'Vendedor',
    desc: 'Gestionás leads y oportunidades. El bot captura prospectos y vos hacés el seguimiento.',
    features: ['Pipeline Kanban', 'Alertas de follow-up', 'Bot califica leads'],
  },
];

export function StepMode({ state, setState, onNext }: Props) {
  const user = useAuthStore((s) => s.user);
  const setTenant = useTenantStore((s) => s.setTenant);
  const tenant = useTenantStore((s) => s.tenant);

  const saveMutation = useMutation({
    mutationFn: () =>
      tenantsApi.update(user!.tenantId, {
        name: tenant?.name ?? state.tenantName,
        slug: tenant?.slug ?? state.slug,
        timezone: tenant?.timezone ?? state.timezone,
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
      <div className={styles.stepIndicator}>Paso 2 de 5</div>
      <h1 className={styles.title}>¿Cómo usás tu negocio?</h1>
      <p className={styles.subtitle}>
        Elegí el modo que mejor describe tu operación. Podés cambiarlo en cualquier momento desde
        Configuración.
      </p>

      <div className={styles.progressBar}>
        <div className={styles.progressFill} style={{ width: '40%' }} />
      </div>

      <div className={styles.cards}>
        {MODES.map((m) => (
          <button
            key={m.value}
            type="button"
            className={[styles.card, state.mode === m.value ? styles.cardActive : '']
              .filter(Boolean)
              .join(' ')}
            onClick={() => setState((prev) => ({ ...prev, mode: m.value }))}
          >
            <span className={styles.cardIcon}>{m.icon}</span>
            <h2 className={styles.cardTitle}>{m.title}</h2>
            <p className={styles.cardDesc}>{m.desc}</p>
            <ul className={styles.cardFeatures}>
              {m.features.map((f) => (
                <li key={f} className={styles.cardFeature}>
                  <span className={styles.featureCheck}>✓</span>
                  {f}
                </li>
              ))}
            </ul>
          </button>
        ))}
      </div>

      <div className={styles.footer}>
        <Button size="lg" loading={saveMutation.isPending} onClick={() => saveMutation.mutate()}>
          Continuar →
        </Button>
      </div>
    </div>
  );
}
