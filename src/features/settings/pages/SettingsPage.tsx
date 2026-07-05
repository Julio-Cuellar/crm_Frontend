import { useLocation } from 'react-router-dom';
import { useTenantStore } from '../../../stores/tenantStore';
import { BusinessSettingsPage } from './BusinessSettingsPage';
import { TeamSettingsPage } from './TeamSettingsPage';
import { ServicesSettingsPage } from './ServicesSettingsPage';
import { WhatsAppSettingsPage } from './WhatsAppSettingsPage';
import { AssistantSettingsPage } from './AssistantSettingsPage';
import styles from './SettingsPage.module.css';

const ALL_SECTIONS = [
  { path: '/app/settings/business', label: 'Negocio', requiresTeam: false },
  { path: '/app/settings/team', label: 'Equipo', requiresTeam: true },
  { path: '/app/settings/services', label: 'Servicios', requiresTeam: false },
  { path: '/app/settings/whatsapp', label: 'WhatsApp', requiresTeam: false },
  { path: '/app/settings/assistant', label: 'Asistente IA', requiresTeam: false },
];

export function SettingsPage() {
  const location = useLocation();
  const tenant = useTenantStore((s) => s.tenant);
  const hasTeam = tenant?.accountType !== 'INDIVIDUAL';

  const SECTIONS = ALL_SECTIONS.filter((s) => !s.requiresTeam || hasTeam);

  const activeSection = SECTIONS.find((s) => location.pathname.startsWith(s.path));
  const currentPath = activeSection?.path ?? SECTIONS[0].path;

  return (
    <div className={styles.layout}>
      <aside className={styles.sideNav}>
        <h2 className={styles.sideNavTitle}>Configuración</h2>
        <nav>
          {SECTIONS.map((section) => (
            <a
              key={section.path}
              href={section.path}
              className={[
                styles.sideNavItem,
                currentPath === section.path ? styles.sideNavItemActive : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {section.label}
            </a>
          ))}
        </nav>
      </aside>

      <div className={styles.content}>
        {currentPath === '/app/settings/business' && <BusinessSettingsPage />}
        {currentPath === '/app/settings/team' && <TeamSettingsPage />}
        {currentPath === '/app/settings/services' && <ServicesSettingsPage />}
        {currentPath === '/app/settings/whatsapp' && <WhatsAppSettingsPage />}
        {currentPath === '/app/settings/assistant' && <AssistantSettingsPage />}
      </div>
    </div>
  );
}
