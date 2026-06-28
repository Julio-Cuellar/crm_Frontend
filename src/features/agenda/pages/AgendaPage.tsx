import styles from './AgendaPage.module.css';

export function AgendaPage() {
  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>Agenda</h1>
      </header>

      <div className={styles.emptyState}>
        <span className={styles.emptyIcon}>📅</span>
        <h2 className={styles.emptyTitle}>Tu calendario de citas</h2>
        <p className={styles.emptyDesc}>
          Gestioná turnos, recordatorios automáticos y disponibilidad horaria
          desde un solo lugar.
        </p>
        <span className={styles.badge}>Próximamente</span>
      </div>
    </div>
  );
}
