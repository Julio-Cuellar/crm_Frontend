import { type FormEvent, useEffect, useState } from 'react';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import { useTenantStore } from '../../../stores/tenantStore';
import { tenantsApi } from '../../../api/tenants';
import { Button } from '../../../components/ui/Button/Button';
import { getErrorMessage } from '../../../utils/errorMessage';
import styles from './AssistantSettingsPage.module.css';

export function AssistantSettingsPage() {
  const queryClient = useQueryClient();
  const tenant = useTenantStore((s) => s.tenant);
  const setTenant = useTenantStore((s) => s.setTenant);
  const [promptText, setPromptText] = useState('');

  useEffect(() => {
    if (tenant) {
      setPromptText(tenant.aiSystemPrompt ?? '');
    }
  }, [tenant]);

  const saveMutation = useMutation({
    mutationFn: (text: string) => {
      if (!tenant) throw new Error('No hay negocio cargado');
      return tenantsApi.updateAIConfig(tenant.id, text.trim() || null);
    },
    onSuccess: (data) => {
      if (tenant) {
        const updatedTenant = { ...tenant, aiSystemPrompt: data.systemPrompt };
        setTenant(updatedTenant);
        queryClient.setQueryData(['tenant', tenant.id], updatedTenant);
      }
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    saveMutation.mutate(promptText);
  }

  if (!tenant) {
    return <div className={styles.loading}>Cargando configuración...</div>;
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Asistente Virtual (Gemini IA)</h1>
        <p className={styles.subtitle}>
          Configura las instrucciones de comportamiento y personalidad del bot de tu negocio.
        </p>
      </div>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>Instrucciones del Asistente</h2>
          <p className={styles.sectionDesc}>
            Escribe detalladamente las reglas del negocio, tus servicios, precios, políticas de cancelación y 
            el tono en el que el bot debe dirigirse a los clientes a través de WhatsApp.
          </p>

          <div className={styles.fieldContainer}>
            <label htmlFor="promptTextarea" className={styles.label}>
              Prompt del Sistema (System Prompt)
            </label>
            <textarea
              id="promptTextarea"
              className={styles.textarea}
              placeholder="Ej: Eres la asistente virtual de la clínica odontológica... Atiendes a los clientes de forma muy cordial..."
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              disabled={saveMutation.isPending}
            />
            <p className={styles.hint}>
              ⚠️ Te sugerimos incluir horarios de atención, precios de servicios clave, correo de contacto y 
              aclarar en qué casos debe delegarse la conversación a una persona humana.
            </p>
          </div>
        </div>

        {saveMutation.isError && (
          <p className={styles.errorMessage}>{getErrorMessage(saveMutation.error)}</p>
        )}

        {saveMutation.isSuccess && (
          <p className={styles.successMessage}>Instrucciones de IA guardadas correctamente.</p>
        )}

        <div className={styles.actions}>
          <Button type="submit" loading={saveMutation.isPending} disabled={saveMutation.isPending}>
            Guardar instrucciones
          </Button>
        </div>
      </form>
    </div>
  );
}
