import type { TeamMemberSummary } from '../../../api/dashboard';
import type { TenantAccountType, TenantMode } from '../../../types/tenant';
import styles from './TeamSection.module.css';

interface Props {
  members: TeamMemberSummary[];
  accountType: TenantAccountType;
  mode: TenantMode;
}

export function TeamSection({ members, accountType, mode }: Props) {
  const isTeam = accountType === 'TEAM';
  const isSales = mode === 'SALES';

  const title = isTeam ? 'Vendedores' : 'Equipo';

  return (
    <section className={styles.section}>
      <div className={styles.header}>
        <h2 className={styles.title}>{title}</h2>
        <span className={styles.count}>{members.length} {members.length === 1 ? 'miembro' : 'miembros'}</span>
      </div>

      <div className={styles.grid}>
        {members.map((member) => (
          <div key={member.id} className={styles.card}>
            <div className={styles.cardHeader}>
              <div className={styles.avatar}>
                {member.name.charAt(0).toUpperCase()}
              </div>
              <div className={styles.identity}>
                <span className={styles.name}>{member.name}</span>
                {isTeam && member.channel && (
                  <span className={styles.channel}>{member.channel}</span>
                )}
              </div>
              <span className={[styles.statusDot, member.status === 'active' ? styles.statusActive : styles.statusIdle].join(' ')} />
            </div>

            <div className={styles.stats}>
              {isSales ? (
                <>
                  <div className={styles.stat}>
                    <span className={styles.statValue}>{member.leads_active ?? 0}</span>
                    <span className={styles.statLabel}>Leads</span>
                  </div>
                  <div className={styles.stat}>
                    <span className={styles.statValue}>
                      ${(member.pipeline_value ?? 0).toLocaleString()}
                    </span>
                    <span className={styles.statLabel}>Pipeline</span>
                  </div>
                  <div className={[styles.stat, (member.followups_due ?? 0) > 0 ? styles.statAlert : ''].filter(Boolean).join(' ')}>
                    <span className={styles.statValue}>{member.followups_due ?? 0}</span>
                    <span className={styles.statLabel}>Follow-ups</span>
                  </div>
                </>
              ) : (
                <>
                  <div className={styles.stat}>
                    <span className={styles.statValue}>{member.appointments_today ?? 0}</span>
                    <span className={styles.statLabel}>Citas hoy</span>
                  </div>
                  <div className={styles.stat}>
                    <span className={styles.statValue}>{member.messages_today}</span>
                    <span className={styles.statLabel}>Mensajes</span>
                  </div>
                  <div className={[styles.stat, (member.followups_due ?? 0) > 0 ? styles.statAlert : ''].filter(Boolean).join(' ')}>
                    <span className={styles.statValue}>{member.followups_due ?? 0}</span>
                    <span className={styles.statLabel}>Pendientes</span>
                  </div>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
