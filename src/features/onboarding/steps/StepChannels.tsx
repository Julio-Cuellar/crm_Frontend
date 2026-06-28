import { Button } from '../../../components/ui/Button/Button';
import type { OnboardingState } from '../pages/OnboardingPage';
import styles from './StepGeneric.module.css';

interface Props {
  state: OnboardingState;
  setState: React.Dispatch<React.SetStateAction<OnboardingState>>;
  onNext: () => void;
  onSkip: () => void;
}

export function StepChannels({ onNext, onSkip }: Props) {
  return (
    <div className={styles.container}>
      <div className={styles.stepIndicator}>Paso 2 de 4</div>
      <h1 className={styles.title}>Conectá tus canales</h1>
      <p className={styles.subtitle}>
        Conectá tu número de WhatsApp Business para empezar a recibir mensajes en el inbox.
      </p>

      <div className={styles.progressBar}>
        <div className={styles.progressFill} style={{ width: '50%' }} />
      </div>

      <div className={styles.channelCard}>
        <span className={styles.channelIcon}>💬</span>
        <div className={styles.channelInfo}>
          <span className={styles.channelName}>WhatsApp Business</span>
          <span className={styles.channelDesc}>Requiere acceso a la API de Meta Business</span>
        </div>
        <button className={styles.channelSkip} onClick={onSkip}>
          Configurar después
        </button>
      </div>

      <div className={styles.footer}>
        <button className={styles.backBtn} onClick={onSkip}>
          Saltar este paso
        </button>
        <Button size="lg" onClick={onNext}>
          Continuar →
        </Button>
      </div>
    </div>
  );
}
