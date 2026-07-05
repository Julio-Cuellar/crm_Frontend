import { useMutation } from '@tanstack/react-query';
import { useAuthStore } from '../../../stores/authStore';
import { tenantsApi } from '../../../api/tenants';
import { useTenantStore } from '../../../stores/tenantStore';
import { Button } from '../../../components/ui/Button/Button';
import type { OnboardingState } from '../pages/OnboardingPage';
import type { TenantAccountType } from '../../../types/tenant';
import styles from './StepAccountType.module.css';

interface Props {
  state: OnboardingState;
  setState: React.Dispatch<React.SetStateAction<OnboardingState>>;
  onNext: () => void;
}

const ACCOUNT_TYPES: {
  value: TenantAccountType;
  icon: string;
  title: string;
  desc: string;
  features: string[];
}[] = [
  {
    value: 'INDIVIDUAL',
    icon: '🧑‍💻',
    title: 'Individual',
    desc: 'Trabajás solo. Tu canal, tus clientes, tu ritmo.',
    features: ['1 usuario', 'Canal propio', 'Agenda o pipeline personal'],
  },
  {
    value: 'BUSINESS',
    icon: '🏢',
    title: 'Negocio',
    desc: 'Tenés un equipo que atiende desde un canal compartido de la empresa.',
    features: ['Múltiples agentes', 'Canal único de empresa', 'Inbox compartido con asignación'],
  },
  {
    value: 'TEAM',
    icon: '👥',
    title: 'Equipo',
    desc: 'Cada colaborador atiende con su propio canal — para vendedores independientes o profesionales con agenda propia.',
    features: ['Múltiples colaboradores', 'Canal propio por colaborador', 'Agenda o pipeline independiente por colaborador'],
  },
];

export function StepAccountType({ state, setState, onNext }: Props) {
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
        mode: tenant?.mode ?? state.mode,
        accountType: state.accountType,
      }),
    onSuccess: (updated) => {
      setTenant(updated);
      onNext();
    },
  });

  return (
    <div className={styles.container}>
      <div className={styles.stepIndicator}>Paso 1 de 5</div>
      <h1 className={styles.title}>¿Cómo está organizado tu negocio?</h1>
      <p className={styles.subtitle}>
        Esto define cómo se estructuran tus canales y tu equipo. Podés cambiarlo más adelante desde
        Configuración.
      </p>

      <div className={styles.progressBar}>
        <div className={styles.progressFill} style={{ width: '20%' }} />
      </div>

      <div className={styles.cards}>
        {ACCOUNT_TYPES.map((t) => (
          <button
            key={t.value}
            type="button"
            className={[styles.card, state.accountType === t.value ? styles.cardActive : '']
              .filter(Boolean)
              .join(' ')}
            onClick={() => setState((prev) => ({ ...prev, accountType: t.value }))}
          >
            <span className={styles.cardIcon}>{t.icon}</span>
            <h2 className={styles.cardTitle}>{t.title}</h2>
            <p className={styles.cardDesc}>{t.desc}</p>
            <ul className={styles.cardFeatures}>
              {t.features.map((f) => (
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
