import { type FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from '../../../components/layout/AuthLayout/AuthLayout';
import { Input } from '../../../components/ui/Input/Input';
import { Button } from '../../../components/ui/Button/Button';
import { useLogin } from '../hooks/useAuthMutations';
import { getErrorMessage } from '../../../utils/errorMessage';
import { ROUTES } from '../../../router/routes';
import styles from './AuthPage.module.css';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const login = useLogin();

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    login.mutate({ email, password });
  }

  return (
    <AuthLayout title="Bienvenido de vuelta" subtitle="Ingresa a tu cuenta de JChat">
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <Input
          label="Correo electrónico"
          type="email"
          placeholder="tu@empresa.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
          autoFocus
        />
        <Input
          label="Contraseña"
          type="password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete="current-password"
        />

        {login.isError && (
          <p className={styles.errorMessage}>{getErrorMessage(login.error)}</p>
        )}

        <Button type="submit" fullWidth loading={login.isPending} size="lg">
          Iniciar sesión
        </Button>
      </form>

      <p className={styles.footer}>
        ¿No tienes cuenta?{' '}
        <Link to={ROUTES.REGISTER} className={styles.link}>
          Crear cuenta
        </Link>
      </p>
    </AuthLayout>
  );
}
