import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { usersApi } from '../../../api/users';
import { Input } from '../../../components/ui/Input/Input';
import { Button } from '../../../components/ui/Button/Button';
import type { OnboardingState } from '../pages/OnboardingPage';
import styles from './StepGeneric.module.css';
import teamStyles from './StepTeam.module.css';

interface Props {
  state: OnboardingState;
  setState: React.Dispatch<React.SetStateAction<OnboardingState>>;
  onNext: () => void;
  onSkip: () => void;
}

export function StepTeam({ onNext }: Props) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState<string[]>([]);

  const inviteMutation = useMutation({
    mutationFn: () => usersApi.invite({ email, role: 'STAFF' }),
    onSuccess: () => {
      setSent((prev) => [...prev, email]);
      setEmail('');
    },
  });

  return (
    <div className={styles.container}>
      <div className={styles.stepIndicator}>Paso 4 de 4</div>
      <h1 className={styles.title}>Invitá a tu equipo</h1>
      <p className={styles.subtitle}>
        Podés invitar colaboradores ahora o hacerlo después desde Configuración.
      </p>

      <div className={styles.progressBar}>
        <div className={styles.progressFill} style={{ width: '100%' }} />
      </div>

      <div className={styles.fields}>
        <div className={teamStyles.inviteRow}>
          <Input
            type="email"
            placeholder="colaborador@empresa.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Button
            variant="secondary"
            loading={inviteMutation.isPending}
            disabled={!email}
            onClick={() => inviteMutation.mutate()}
          >
            Invitar
          </Button>
        </div>

        {sent.length > 0 && (
          <ul className={teamStyles.sentList}>
            {sent.map((e) => (
              <li key={e} className={teamStyles.sentItem}>
                <span>✓</span> {e}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className={styles.footer}>
        <button className={styles.backBtn} onClick={onNext}>
          Saltar este paso
        </button>
        <Button size="lg" onClick={onNext}>
          Continuar →
        </Button>
      </div>
    </div>
  );
}
