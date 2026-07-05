import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTenantStore } from '../../../stores/tenantStore';
import { dashboardApi } from '../../../api/dashboard';
import { Spinner } from '../../../components/ui/Spinner/Spinner';
import { TeamSection } from '../components/TeamSection';
import type { DashboardServicesResponse, DashboardSalesResponse } from '../../../api/dashboard';
import styles from './DashboardPage.module.css';

export function DashboardPage() {
  const tenant = useTenantStore((s) => s.tenant);

  const [activeMode, setActiveMode] = useState<'SERVICES' | 'SALES'>('SERVICES');

  useEffect(() => {
    if (tenant?.mode) setActiveMode(tenant.mode);
  }, [tenant]);

  const accountType = tenant?.accountType ?? 'INDIVIDUAL';
  const enabledModules = tenant?.enabledModules?.length ? tenant.enabledModules : [tenant?.mode ?? 'SERVICES'];
  const hasBothModules = enabledModules.includes('SERVICES') && enabledModules.includes('SALES');

  const { data: stats, isLoading, error } = useQuery({
    queryKey: ['dashboardStats', activeMode, accountType],
    queryFn: () => dashboardApi.getStats(activeMode, accountType),
    refetchOnWindowFocus: false,
    retry: 1,
  });

  if (isLoading) {
    return (
      <div className={styles.container} style={{ justifyContent: 'center', alignItems: 'center' }}>
        <Spinner size="lg" />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className={styles.container}>
        <div className={styles.emptyState}>
          <span className={styles.emptyStateIcon}>⚠️</span>
          <p className={styles.emptyStateText}>Error al cargar las estadísticas del panel de operaciones.</p>
        </div>
      </div>
    );
  }

  const isServices = stats.mode === 'SERVICES';
  const servicesStats = stats as DashboardServicesResponse;
  const salesStats = stats as DashboardSalesResponse;

  return (
    <div className={styles.container}>
      {/* Barra Superior */}
      <header className={styles.header}>
        <h1 className={styles.title}>Dashboard</h1>

        {/* Toggle solo si el tenant tiene ambos módulos habilitados */}
        {hasBothModules && (
          <div className={styles.toggleContainer}>
            <button
              onClick={() => setActiveMode('SERVICES')}
              className={[
                styles.toggleButton,
                activeMode === 'SERVICES' ? styles.toggleButtonActive : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              🏥 Servicios
            </button>
            <button
              onClick={() => setActiveMode('SALES')}
              className={[
                styles.toggleButton,
                activeMode === 'SALES' ? styles.toggleButtonActive : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              💼 Ventas
            </button>
          </div>
        )}
      </header>

      {/* Alerta de Recordatorios Fallidos (Modo Servicios) */}
      {isServices && servicesStats.has_failed_reminders && (
        <div className={styles.alertBanner}>
          <span className={styles.alertIcon}>⚠️</span>
          <div>
            <strong>Alerta:</strong> Se detectaron recordatorios automáticos de citas que fallaron en su envío hoy. Revisá el listado en la columna derecha para ver detalles.
          </div>
        </div>
      )}

      {/* Grilla de Tarjetas KPI */}
      <section className={styles.kpiGrid}>
        {stats.kpis.map((kpi, i) => {
          // Determina el icono según el modo
          const kpiIcon = isServices
            ? ['📅', '✉️', '🔔', '🤖'][i] || '📈'
            : ['👥', '💵', '🏆', '⚡'][i] || '📈';

          return (
            <div key={kpi.label} className={styles.kpiCard}>
              <div className={styles.kpiLabel}>
                <span className={styles.kpiIcon}>{kpiIcon}</span>
                {kpi.label}
              </div>
              <div
                className={[styles.kpiValue, kpi.is_alert ? styles.kpiValueAlert : ''].filter(Boolean).join(' ')}
              >
                {kpi.value}
              </div>
              <div className={styles.kpiDelta}>
                <span
                  className={
                    kpi.direction === 'up'
                      ? styles.deltaUp
                      : kpi.direction === 'down'
                      ? styles.deltaDown
                      : styles.deltaNeutral
                  }
                >
                  {kpi.direction === 'up' ? '▲' : kpi.direction === 'down' ? '▼' : '▬'} {kpi.delta}
                </span>
              </div>
            </div>
          );
        })}
      </section>

      {/* Grid Principal */}
      <div className={styles.mainGrid}>
        {isServices ? (
          <>
            {/* Columna Izquierda: Citas del día */}
            <main className={styles.sectionCard}>
              <h2 className={styles.sectionTitle}>Agenda del Día</h2>
              {servicesStats.appointments.length === 0 ? (
                <div className={styles.emptyState}>
                  <span className={styles.emptyStateIcon}>📅</span>
                  <p className={styles.emptyStateText}>No hay citas programadas para hoy.</p>
                </div>
              ) : (
                <div className={styles.appointmentList}>
                  {servicesStats.appointments.map((appt) => (
                    <div
                      key={appt.id}
                      className={[
                        styles.appointmentItem,
                        styles[`status${appt.status}`],
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    >
                      <span className={styles.apptTime}>{appt.time} hs</span>
                      <div className={styles.apptInfo}>
                        <span className={styles.apptName}>{appt.name}</span>
                        <span className={styles.apptDetail}>{appt.detail}</span>
                      </div>
                      <span className={styles.apptPlatform}>
                        {appt.platform === 'whatsapp' ? '🟢' : '🌸'}
                      </span>
                      <span
                        className={[
                          styles.apptStatus,
                          styles[`status${appt.status}`],
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        {appt.status === 'PENDING' && 'Pendiente'}
                        {appt.status === 'CONFIRMED' && 'Confirmada'}
                        {appt.status === 'COMPLETED' && 'Completada'}
                        {appt.status === 'CANCELLED' && 'Cancelada'}
                        {appt.status === 'NO_SHOW' && 'No asistió'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </main>

            {/* Columna Derecha: Actividad del Bot + Recordatorios */}
            <aside style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
              {/* Actividad del Bot */}
              <div className={styles.sectionCard}>
                <h2 className={styles.sectionTitle}>Actividad del Bot</h2>
                {servicesStats.bot_activity.length === 0 ? (
                  <div className={styles.emptyState}>
                    <p className={styles.emptyStateText}>Sin actividad reciente.</p>
                  </div>
                ) : (
                  <div className={styles.botActivityList}>
                    {servicesStats.bot_activity.map((act) => (
                      <div key={act.id} className={styles.activityItem}>
                        <span
                          className={[
                            styles.activityBullet,
                            styles[`bullet_${act.status}`],
                          ]
                            .filter(Boolean)
                            .join(' ')}
                        />
                        <div className={styles.activityInfo}>
                          <span className={styles.activityMsg}>{act.message}</span>
                          <span className={styles.activityTime}>{act.time}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recordatorios enviados */}
              <div className={styles.sectionCard}>
                <h2 className={styles.sectionTitle}>Recordatorios del Día</h2>
                {servicesStats.reminders.length === 0 ? (
                  <div className={styles.emptyState}>
                    <p className={styles.emptyStateText}>No se enviaron recordatorios hoy.</p>
                  </div>
                ) : (
                  <div className={styles.reminderList}>
                    {servicesStats.reminders.map((rem) => (
                      <div key={rem.id} className={styles.reminderItem}>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <span className={styles.reminderName}>{rem.name}</span>
                          <span className={styles.reminderTime}>{rem.time} hs</span>
                        </div>
                        <div className={styles.reminderStatus}>
                          {rem.status === 'sent' && (
                            <span className={styles.rem_sent} title="Enviado exitosamente">
                              ✓ Enviado
                            </span>
                          )}
                          {rem.status === 'pending' && (
                            <span className={styles.rem_pending} title="Pendiente de envío">
                              ⏰ Pendiente
                            </span>
                          )}
                          {rem.status === 'failed' && (
                            <div className={styles.rem_failed}>
                              <span title="Fallo en el envío">❌ Falló</span>
                              <span className={styles.reminderError}>{rem.error_message}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </aside>
          </>
        ) : (
          <>
            {/* Columna Izquierda: Pipeline Funnel */}
            <main className={styles.sectionCard}>
              <h2 className={styles.sectionTitle}>Resumen del Pipeline</h2>
              {salesStats.pipeline_summary.length === 0 ? (
                <div className={styles.emptyState}>
                  <p className={styles.emptyStateText}>Sin leads en el pipeline actual.</p>
                </div>
              ) : (
                <div className={styles.funnelContainer}>
                  {salesStats.pipeline_summary.map((stage) => {
                    const maxVal =
                      Math.max(...salesStats.pipeline_summary.map((s) => s.value)) || 1;
                    const fillPercent = Math.round((stage.value / maxVal) * 100);
                    return (
                      <div key={stage.stage} className={styles.funnelRow}>
                        <div className={styles.funnelLabelRow}>
                          <span className={styles.funnelStage}>
                            {stage.stage} ({stage.count} leads)
                          </span>
                          <span className={styles.funnelValue}>
                            ${stage.value.toLocaleString()}
                          </span>
                        </div>
                        <div className={styles.funnelBarBg}>
                          <div
                            className={styles.funnelBarFill}
                            style={{
                              width: `${fillPercent}%`,
                              backgroundColor: stage.color,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </main>

            {/* Columna Derecha: Seguimientos vencidos + Actividad Bot */}
            <aside style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
              {/* Alertas de seguimiento */}
              <div className={styles.sectionCard}>
                <h2 className={styles.sectionTitle}>Seguimientos Vencidos</h2>
                {salesStats.followups.length === 0 ? (
                  <div className={styles.emptyState}>
                    <span className={styles.emptyStateIcon}>🎉</span>
                    <p className={styles.emptyStateText}>¡Excelente! No tenés seguimientos pendientes.</p>
                  </div>
                ) : (
                  <div className={styles.reminderList}>
                    {salesStats.followups.map((lead) => (
                      <div
                        key={lead.id}
                        className={[
                          styles.followupItem,
                          styles[`urgency_${lead.urgency}`],
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        <div className={styles.followupInfo}>
                          <span className={styles.followupName}>{lead.name}</span>
                          <span className={styles.followupDetail}>{lead.detail}</span>
                        </div>
                        <span
                          className={[
                            styles.followupDays,
                            lead.urgency === 'hot'
                              ? styles.days_hot
                              : lead.urgency === 'warm'
                              ? styles.days_warm
                              : styles.days_ok,
                          ]
                            .filter(Boolean)
                            .join(' ')}
                        >
                          {lead.days_inactive} {lead.days_inactive === 1 ? 'día' : 'días'} sin contacto
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Actividad del Bot */}
              <div className={styles.sectionCard}>
                <h2 className={styles.sectionTitle}>Actividad del Bot</h2>
                {salesStats.bot_activity.length === 0 ? (
                  <div className={styles.emptyState}>
                    <p className={styles.emptyStateText}>Sin actividad reciente.</p>
                  </div>
                ) : (
                  <div className={styles.botActivityList}>
                    {salesStats.bot_activity.map((act) => (
                      <div key={act.id} className={styles.activityItem}>
                        <span
                          className={[
                            styles.activityBullet,
                            styles[`bullet_${act.status}`],
                          ]
                            .filter(Boolean)
                            .join(' ')}
                        />
                        <div className={styles.activityInfo}>
                          <span className={styles.activityMsg}>{act.message}</span>
                          <span className={styles.activityTime}>{act.time}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </aside>
          </>
        )}
      </div>

      {/* Sección de equipo: visible para BUSINESS y TEAM */}
      {stats.team_summary && stats.team_summary.length > 0 && (
        <TeamSection
          members={stats.team_summary}
          accountType={accountType}
          mode={activeMode}
        />
      )}
    </div>
  );
}
