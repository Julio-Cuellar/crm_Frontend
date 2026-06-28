import { type FormEvent, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AuthLayout } from '../../../components/layout/AuthLayout/AuthLayout';
import { Input } from '../../../components/ui/Input/Input';
import { Button } from '../../../components/ui/Button/Button';
import { useVerifyEmail } from '../hooks/useAuthMutations';
import { getErrorMessage } from '../../../utils/errorMessage';
import styles from './AuthPage.module.css';

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const email = searchParams.get('email') ?? '';

  const [token, setToken] = useState('');

  const verify = useVerifyEmail();

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    verify.mutate({ email, token });
  }

  return (
    <AuthLayout
      title="Verifica tu correo"
      subtitle={`Enviamos un código de 6 dígitos a ${email}`}
    >
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <Input
          label="Código de verificación"
          type="text"
          inputMode="numeric"
          placeholder="123456"
          maxLength={6}
          value={token}
          onChange={(e) => setToken(e.target.value.replace(/\D/g, ''))}
          required
          autoFocus
          autoComplete="one-time-code"
        />

        {verify.isError && (
          <p className={styles.errorMessage}>{getErrorMessage(verify.error)}</p>
        )}

        <Button
          type="submit"
          fullWidth
          loading={verify.isPending}
          size="lg"
          disabled={token.length < 6}
        >
          Verificar
        </Button>
      </form>

      <p className={styles.footer}>
        ¿No recibiste el correo? Revisa tu carpeta de spam.
      </p>
    </AuthLayout>
  );
}
