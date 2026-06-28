import { Button } from '../../../components/ui/Button/Button';
import type { TenantMode } from '../../../types/tenant';
import styles from './StepDone.module.css';

interface Props {
  onFinish: () => void;
  tenantName: string;
  mode: TenantMode;
}

export function StepDone({ onFinish, tenantName, mode }: Props) {
  return (
    <div className={styles.container}>
      <span className={styles.emoji}>🎉</span>
      <h1 className={styles.title}>¡Todo listo, {tenantName}!</h1>
      <p className={styles.subtitle}>
        Tu cuenta está configurada en modo{' '}
        <strong>{mode === 'SERVICES' ? 'Negocio de servicios' : 'Ventas'}</strong>.
        Podés empezar a usar JChat CRM ahora mismo.
      </p>
      <Button size="lg" onClick={onFinish}>
        Ir al Dashboard →
      </Button>
    </div>
  );
}
