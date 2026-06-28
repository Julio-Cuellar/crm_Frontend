import { type FormEvent, useEffect, useState } from 'react';
import { useTenantStore } from '../../../stores/tenantStore';
import { useUpdateTenant } from '../hooks/useSettingsMutations';
import { Input } from '../../../components/ui/Input/Input';
import { Button } from '../../../components/ui/Button/Button';
import { getErrorMessage } from '../../../utils/errorMessage';
import type { TenantMode } from '../../../types/tenant';
import styles from './BusinessSettingsPage.module.css';

export function BusinessSettingsPage() {
  const tenant = useTenantStore((s) => s.tenant);
  const updateTenant = useUpdateTenant();

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [timezone, setTimezone] = useState('');
  const [mode, setMode] = useState<TenantMode>('SERVICES');

  useEffect(() => {
    if (tenant) {
      setName(tenant.name);
      setSlug(tenant.slug);
      setTimezone(tenant.timezone);
      setMode(tenant.mode);
    }
  }, [tenant]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!tenant) return;
    updateTenant.mutate({
      name,
      slug,
      timezone,
      locale: tenant.locale,
      phoneNumberId: tenant.phoneNumberId,
      mode,
    });
  }

  if (!tenant) {
    return <div className={styles.loading}>Cargando...</div>;
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Negocio</h1>
        <p className={styles.subtitle}>Información y configuración de tu cuenta</p>
      </div>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>

        {/* Selector de modo */}
        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>Tipo de negocio</h2>
          <p className={styles.sectionDesc}>
            Define cómo funciona tu CRM. Puedes cambiarlo en cualquier momento.
          </p>
          <div className={styles.modeGrid}>
            <button
              type="button"
              className={[styles.modeCard, mode === 'SERVICES' ? styles.modeCardActive : '']
                .filter(Boolean)
                .join(' ')}
              onClick={() => setMode('SERVICES')}
            >
              <span className={styles.modeIcon}>🗓️</span>
              <div className={styles.modeInfo}>
                <span className={styles.modeName}>Negocio de servicios</span>
                <span className={styles.modeDesc}>
                  Agenda de citas, recordatorios automáticos y gestión por horarios.
                </span>
              </div>
              <span className={styles.modeCheck}>{mode === 'SERVICES' ? '✓' : ''}</span>
            </button>

            <button
              type="button"
              className={[styles.modeCard, mode === 'SALES' ? styles.modeCardActive : '']
                .filter(Boolean)
                .join(' ')}
              onClick={() => setMode('SALES')}
            >
              <span className={styles.modeIcon}>🎯</span>
              <div className={styles.modeInfo}>
                <span className={styles.modeName}>Equipo de ventas</span>
                <span className={styles.modeDesc}>
                  Pipeline de leads, seguimiento y automatización de propuestas.
                </span>
              </div>
              <span className={styles.modeCheck}>{mode === 'SALES' ? '✓' : ''}</span>
            </button>
          </div>
        </div>

        {/* Datos del negocio */}
        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>Datos del negocio</h2>
          <div className={styles.fields}>
            <Input
              label="Nombre del negocio"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Input
              label="Identificador (slug)"
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'))}
              hint="Solo letras minúsculas, números y guiones"
              required
            />
            <Input
              label="Zona horaria"
              type="text"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              hint="Ej: America/Argentina/Buenos_Aires"
            />
          </div>
        </div>

        {updateTenant.isError && (
          <p className={styles.errorMessage}>{getErrorMessage(updateTenant.error)}</p>
        )}

        {updateTenant.isSuccess && (
          <p className={styles.successMessage}>Cambios guardados correctamente.</p>
        )}

        <div className={styles.actions}>
          <Button type="submit" loading={updateTenant.isPending}>
            Guardar cambios
          </Button>
        </div>
      </form>
    </div>
  );
}
