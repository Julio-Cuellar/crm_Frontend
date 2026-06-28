import { type FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from '../../../components/layout/AuthLayout/AuthLayout';
import { Input } from '../../../components/ui/Input/Input';
import { Button } from '../../../components/ui/Button/Button';
import { useRegister } from '../hooks/useAuthMutations';
import { getErrorMessage } from '../../../utils/errorMessage';
import { ROUTES } from '../../../router/routes';
import styles from './AuthPage.module.css';

export function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [tenantName, setTenantName] = useState('');
  const [password, setPassword] = useState('');

  const register = useRegister();

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    register.mutate({ name, email, tenantName, password });
  }

  return (
    <AuthLayout title="Crear cuenta" subtitle="Comienza tu prueba gratuita de 14 días">
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <Input
          label="Tu nombre"
          type="text"
          placeholder="Juan García"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          autoFocus
          autoComplete="name"
        />
        <Input
          label="Nombre de tu negocio"
          type="text"
          placeholder="Clínica San José"
          value={tenantName}
          onChange={(e) => setTenantName(e.target.value)}
          required
        />
        <Input
          label="Correo electrónico"
          type="email"
          placeholder="tu@empresa.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
        />
        <Input
          label="Contraseña"
          type="password"
          placeholder="Mínimo 8 caracteres"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete="new-password"
          hint="Mínimo 8 caracteres"
        />

        {register.isError && (
          <p className={styles.errorMessage}>{getErrorMessage(register.error)}</p>
        )}

        <Button type="submit" fullWidth loading={register.isPending} size="lg">
          Crear cuenta
        </Button>
      </form>

      <p className={styles.footer}>
        ¿Ya tienes cuenta?{' '}
        <Link to={ROUTES.LOGIN} className={styles.link}>
          Iniciar sesión
        </Link>
      </p>
    </AuthLayout>
  );
}
