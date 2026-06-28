import styles from './PipelinePage.module.css';

export function PipelinePage() {
  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>Pipeline</h1>
      </header>

      <div className={styles.emptyState}>
        <span className={styles.emptyIcon}>🎯</span>
        <h2 className={styles.emptyTitle}>Tu embudo de ventas</h2>
        <p className={styles.emptyDesc}>
          Seguí tus prospectos por etapa, registrá actividad y gestioná
          follow-ups desde un tablero Kanban.
        </p>
        <span className={styles.badge}>Próximamente</span>
      </div>
    </div>
  );
}
