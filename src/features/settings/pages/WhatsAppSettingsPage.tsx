import { type FormEvent, useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { tenantsApi } from '../../../api/tenants';
import { Input } from '../../../components/ui/Input/Input';
import { Button } from '../../../components/ui/Button/Button';
import { getErrorMessage } from '../../../utils/errorMessage';
import styles from './BusinessSettingsPage.module.css';

export function WhatsAppSettingsPage() {
  const queryClient = useQueryClient();

  const [phoneNumberId, setPhoneNumberId] = useState('');
  const [whatsappApiToken, setWhatsappApiToken] = useState('');
  const [metaAppSecret, setMetaAppSecret] = useState('');

  // 1. Obtener la configuración actual de WhatsApp
  const { data: config, isLoading, isError, error } = useQuery({
    queryKey: ['whatsappConfig'],
    queryFn: tenantsApi.getWhatsAppConfig,
    retry: false,
  });

  useEffect(() => {
    if (config) {
      setPhoneNumberId(config.phoneNumberId ?? '');
      setWhatsappApiToken(config.whatsappApiToken ?? '');
      setMetaAppSecret(config.metaAppSecret ?? '');
    }
  }, [config]);

  // 2. Mutación para guardar la configuración
  const saveMutation = useMutation({
    mutationFn: tenantsApi.updateWhatsAppConfig,
    onSuccess: (updated) => {
      queryClient.setQueryData(['whatsappConfig'], updated);
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    saveMutation.mutate({
      phoneNumberId: phoneNumberId.trim() || null,
      whatsappApiToken: whatsappApiToken.trim() || null,
      metaAppSecret: metaAppSecret.trim() || null,
    });
  }

  if (isLoading) {
    return <div className={styles.loading}>Cargando configuración...</div>;
  }

  if (isError) {
    return (
      <div className={styles.page}>
        <p className={styles.errorMessage}>
          Error al cargar configuración: {getErrorMessage(error)}
        </p>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Canal de WhatsApp</h1>
        <p className={styles.subtitle}>Conecta tu cuenta de WhatsApp Business para automatizar tus chats</p>
      </div>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        {/* Credenciales de Meta */}
        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>Credenciales de Meta Developers</h2>
          <p className={styles.sectionDesc}>
            Ingresa las credenciales obtenidas desde tu aplicación en Meta for Developers.
          </p>
          <div className={styles.fields}>
            <Input
              label="Phone Number ID"
              type="text"
              placeholder="Ej: 109384592039485"
              value={phoneNumberId}
              onChange={(e) => setPhoneNumberId(e.target.value)}
              hint="El identificador numérico del número telefónico en el panel de Meta."
              required
            />
            <Input
              label="Meta Access Token (Permanente)"
              type="password"
              placeholder="Escribe tu token permanente..."
              value={whatsappApiToken}
              onChange={(e) => setWhatsappApiToken(e.target.value)}
              hint="El token de acceso permanente del sistema para enviar mensajes."
              required
            />
            <Input
              label="Meta App Secret"
              type="password"
              placeholder="App Secret de tu aplicación en Meta..."
              value={metaAppSecret}
              onChange={(e) => setMetaAppSecret(e.target.value)}
              hint="Usado para verificar la firma de los webhooks entrantes. Encuéntralo en Meta for Developers → Tu app → Configuración → Básica → App Secret."
            />
          </div>
        </div>

        {/* Datos de configuración del Webhook */}
        <div className={styles.section} style={{ marginTop: '2rem' }}>
          <h2 className={styles.sectionTitle}>Configuración del Webhook en Meta</h2>
          <p className={styles.sectionDesc}>
            Copia los siguientes datos en la configuración del Webhook de WhatsApp de tu aplicación de Meta:
          </p>
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
            padding: '1.25rem',
            borderRadius: 'var(--border-radius-lg)',
            backgroundColor: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid rgba(255, 255, 255, 0.08)'
          }}>
            <div>
              <strong style={{ display: 'block', fontSize: '0.875rem', marginBottom: '0.25rem', color: 'var(--color-text)' }}>
                URL de devolución de llamada (Callback URL)
              </strong>
              <code style={{
                fontFamily: 'monospace',
                fontSize: '0.85rem',
                padding: '0.25rem 0.5rem',
                backgroundColor: 'rgba(0, 0, 0, 0.2)',
                borderRadius: '4px',
                color: 'var(--color-primary)'
              }}>
                {window.location.origin.replace('5173', '8000')}/api/v1/bridge/webhook
              </code>
            </div>

            <div>
              <strong style={{ display: 'block', fontSize: '0.875rem', marginBottom: '0.25rem', color: 'var(--color-text)' }}>
                Token de verificación (Verify Token)
              </strong>
              <code style={{
                fontFamily: 'monospace',
                fontSize: '0.85rem',
                padding: '0.25rem 0.5rem',
                backgroundColor: 'rgba(0, 0, 0, 0.2)',
                borderRadius: '4px',
                color: 'var(--color-primary)'
              }}>
                dev_verify_token_meta_crm
              </code>
            </div>

            <div style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginTop: '0.5rem' }}>
              ⚠️ Asegúrate de suscribirte al campo <strong>messages</strong> en la sección de Webhooks de WhatsApp en tu aplicación de Meta.
            </div>
          </div>
        </div>

        {saveMutation.isError && (
          <p className={styles.errorMessage}>{getErrorMessage(saveMutation.error)}</p>
        )}

        {saveMutation.isSuccess && (
          <p className={styles.successMessage}>Configuración de WhatsApp guardada correctamente.</p>
        )}

        <div className={styles.actions}>
          <Button type="submit" loading={saveMutation.isPending}>
            Guardar configuración
          </Button>
        </div>
      </form>
    </div>
  );
}
