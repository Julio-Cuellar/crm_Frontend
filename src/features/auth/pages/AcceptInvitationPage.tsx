import { type FormEvent, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AuthLayout } from '../../../components/layout/AuthLayout/AuthLayout';
import { Input } from '../../../components/ui/Input/Input';
import { Button } from '../../../components/ui/Button/Button';
import { Spinner } from '../../../components/ui/Spinner/Spinner';
import { authApi } from '../../../api/auth';
import { useAcceptInvitation } from '../hooks/useAuthMutations';
import { getErrorMessage } from '../../../utils/errorMessage';
import styles from './AuthPage.module.css';

export function AcceptInvitationPage() {
  const { token } = useParams<{ token: string }>();

  const [name, setName] = useState('');
  const [password, setPassword] = useState('');

  const { data: invitation, isLoading, isError: isLoadError } = useQuery({
    queryKey: ['invitation', token],
    queryFn: () => authApi.getInvitationDetails(token!),
    enabled: !!token,
    retry: false,
  });

  const accept = useAcceptInvitation();

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    accept.mutate({ token: token!, name, password });
  }

  if (isLoading) {
    return (
      <div className={styles.centered}>
        <Spinner size="lg" />
      </div>
    );
  }

  if (isLoadError || !invitation) {
    return (
      <AuthLayout title="Invitación inválida">
        <p className={styles.errorMessage}>
          Este enlace de invitación no es válido o ya fue utilizado.
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Aceptar invitación"
      subtitle={`Te invitaron a unirte a ${invitation.tenantName}`}
    >
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <Input
          label="Correo electrónico"
          type="email"
          value={invitation.email}
          disabled
        />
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
          label="Contraseña"
          type="password"
          placeholder="Mínimo 8 caracteres"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete="new-password"
        />

        {accept.isError && (
          <p className={styles.errorMessage}>{getErrorMessage(accept.error)}</p>
        )}

        <Button type="submit" fullWidth loading={accept.isPending} size="lg">
          Unirme al equipo
        </Button>
      </form>
    </AuthLayout>
  );
}
