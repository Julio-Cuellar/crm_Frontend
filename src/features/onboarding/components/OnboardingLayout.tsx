import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../../stores/authStore';
import { ROUTES } from '../../../router/routes';
import styles from './OnboardingLayout.module.css';

interface Step {
  id: string;
  label: string;
}

interface OnboardingLayoutProps {
  steps: Step[];
  currentStep: number;
  onSkip: () => void;
  onPrev?: () => void;
  children: ReactNode;
}

export function OnboardingLayout({ steps, currentStep, onSkip, onPrev, children }: OnboardingLayoutProps) {
  const isLastStep = currentStep === steps.length - 1;
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const navigate = useNavigate();

  function handleLogout() {
    clearAuth();
    navigate(ROUTES.LOGIN, { replace: true });
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.logoGroup}>
          <div className={styles.logo}>
            <span className={styles.logoMark}>J</span>
            <span className={styles.logoText}>JChat CRM</span>
          </div>
          {onPrev && currentStep > 0 && (
            <button className={styles.backBtn} onClick={onPrev}>
              ← Volver
            </button>
          )}
        </div>

        <nav className={styles.steps}>
          {steps.map((step, index) => (
            <div
              key={step.id}
              className={[
                styles.step,
                index < currentStep ? styles.stepDone : '',
                index === currentStep ? styles.stepActive : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <span className={styles.stepNumber}>
                {index < currentStep ? '✓' : index + 1}
              </span>
              <span className={styles.stepLabel}>{step.label}</span>
              {index < steps.length - 1 && <span className={styles.stepConnector} />}
            </div>
          ))}
        </nav>

        <div className={styles.headerActions}>
          {!isLastStep && (
            <button className={styles.skipBtn} onClick={onSkip}>
              Saltar por ahora
            </button>
          )}
          <button className={styles.logoutBtn} onClick={handleLogout}>
            Cerrar sesión
          </button>
        </div>
      </header>

      <main className={styles.main}>
        <div key={currentStep} className={styles.stepContainer}>
          {children}
        </div>
      </main>
    </div>
  );
}
