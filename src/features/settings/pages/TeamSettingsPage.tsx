import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { usersApi } from '../../../api/users';
import { useInviteUser } from '../hooks/useTeamMutations';
import { Input } from '../../../components/ui/Input/Input';
import { Button } from '../../../components/ui/Button/Button';
import { Spinner } from '../../../components/ui/Spinner/Spinner';
import type { UserRole } from '../../../types/auth';
import styles from './TeamSettingsPage.module.css';

export function TeamSettingsPage() {
  const { data: team = [], isLoading, error } = useQuery({
    queryKey: ['team'],
    queryFn: () => usersApi.list(),
  });

  const inviteUser = useInviteUser();

  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('STAFF');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!email.trim()) {
      setFormError('El correo electrónico es requerido');
      return;
    }

    try {
      await inviteUser.mutateAsync({
        email: email.trim(),
        role,
      });

      setEmail('');
      setRole('STAFF');
      setFormSuccess('¡Invitación enviada correctamente!');
    } catch (err: any) {
      setFormError(err.response?.data?.detail?.message || 'Error al enviar la invitación');
    }
  };

  if (isLoading) {
    return (
      <div className={styles.container} style={{ justifyContent: 'center', alignItems: 'center' }}>
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.titleSection}>
          <h1 className={styles.title}>Equipo</h1>
          <p className={styles.subtitle}>Administra los accesos y roles de tus colaboradores</p>
        </div>
      </header>

      {error ? (
        <div className={styles.emptyState}>
          <p className={styles.emptyStateText}>Error al cargar los miembros del equipo.</p>
        </div>
      ) : (
        <main className={styles.mainGrid}>
          {/* List of members */}
          <div className={styles.sectionCard}>
            <h2 className={styles.sectionTitle}>Colaboradores</h2>
            {team.length === 0 ? (
              <div className={styles.emptyState}>
                <p className={styles.emptyStateText}>No se encontraron colaboradores.</p>
              </div>
            ) : (
              <div className={styles.memberList}>
                {team.map((member) => (
                  <div key={member.id} className={memberItemClass(member.isActive)}>
                    <div className={styles.memberInfo}>
                      <span className={styles.memberName}>{member.fullName || 'Invitado'}</span>
                      <span className={styles.memberEmail}>{member.email}</span>
                    </div>
                    <div className={styles.memberMeta}>
                      <span className={[styles.badge, roleClass(member.role)].join(' ')}>
                        {member.role === 'OWNER' && 'Propietario'}
                        {member.role === 'ADMIN' && 'Administrador'}
                        {member.role === 'STAFF' && 'Operador'}
                      </span>
                      <span className={[styles.badge, statusClass(member.isActive)].join(' ')}>
                        {member.isActive ? 'Activo' : 'Pendiente'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Invitation Panel */}
          <div className={styles.sectionCard}>
            <h2 className={styles.sectionTitle}>Invitar Colaborador</h2>
            <form onSubmit={handleInvite} className={styles.form}>
              <Input
                label="Correo electrónico"
                placeholder="Ej: colaborador@empresa.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                type="email"
              />

              <div className={styles.selectWrapper}>
                <label className={styles.label}>Rol de acceso</label>
                <select
                  className={styles.select}
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                >
                  <option value="STAFF">Operador (Acceso limitado)</option>
                  <option value="ADMIN">Administrador (Acceso completo)</option>
                </select>
              </div>

              {formError && <p className={styles.errorText}>{formError}</p>}
              {formSuccess && <p className={styles.successText}>{formSuccess}</p>}

              <Button type="submit" loading={inviteUser.isPending} fullWidth>
                Enviar Invitación
              </Button>
            </form>
          </div>
        </main>
      )}
    </div>
  );
}

// Helpers
function memberItemClass(isActive: boolean) {
  return [styles.memberItem, !isActive ? styles.memberItemPending : ''].filter(Boolean).join(' ');
}

function roleClass(role: string) {
  return role === 'OWNER' || role === 'ADMIN' ? styles.roleAdmin : styles.roleMember;
}

function statusClass(isActive: boolean) {
  return isActive ? styles.statusActive : styles.statusPending;
}
