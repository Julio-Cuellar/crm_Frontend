import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../../stores/authStore';
import { useTenantStore } from '../../../stores/tenantStore';
import { useThemeStore } from '../../../stores/themeStore';
import { NavIcon } from '../../icons/NavIcons';
import { ROUTES } from '../../../router/routes';
import styles from './Sidebar.module.css';

const BASE_NAV_ITEMS_HEAD = [
  { to: ROUTES.INBOX,     label: 'Inbox',     icon: 'inbox'     as const },
  { to: ROUTES.DASHBOARD, label: 'Dashboard', icon: 'dashboard' as const },
];

const MODULE_NAV_ITEMS = {
  SERVICES: { to: ROUTES.AGENDA,   label: 'Agenda',   icon: 'calendar' as const },
  SALES:    { to: ROUTES.PIPELINE, label: 'Pipeline', icon: 'pipeline' as const },
};

const MODULE_ORDER = ['SERVICES', 'SALES'] as const;

const BASE_NAV_ITEMS_TAIL = [
  { to: ROUTES.CUSTOMERS, label: 'Clientes', icon: 'users' as const },
];

export function Sidebar() {
  const user = useAuthStore((s) => s.user);
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const tenant = useTenantStore((s) => s.tenant);
  const { theme, toggleTheme } = useThemeStore();
  const navigate = useNavigate();
  const [showMenu, setShowMenu] = useState(false);

  const enabledModules = tenant?.enabledModules?.length ? tenant.enabledModules : [tenant?.mode ?? 'SERVICES'];
  const navItems = [
    ...BASE_NAV_ITEMS_HEAD,
    ...MODULE_ORDER.filter((m) => enabledModules.includes(m)).map((m) => MODULE_NAV_ITEMS[m]),
    ...BASE_NAV_ITEMS_TAIL,
  ];

  function handleLogout() {
    setShowMenu(false);
    clearAuth();
    navigate(ROUTES.LOGIN, { replace: true });
  }

  return (
    <aside className={styles.sidebar}>
      <div className={styles.logo}>
        <span className={styles.logoMark}>J</span>
        <span className={styles.logoText}>Chat CRM</span>
      </div>

      <nav className={styles.nav}>
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              [styles.navItem, isActive ? styles.navItemActive : ''].filter(Boolean).join(' ')
            }
          >
            <span className={styles.navIcon}><NavIcon name={item.icon} /></span>
            <span className={styles.navLabel}>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className={styles.bottom}>
        <div className={styles.bottomNav}>
          <NavLink
            to={ROUTES.SETTINGS_BUSINESS}
            className={({ isActive }) =>
              [styles.navItem, isActive ? styles.navItemActive : ''].filter(Boolean).join(' ')
            }
          >
            <span className={styles.navIcon}><NavIcon name="settings" /></span>
            <span className={styles.navLabel}>Configuración</span>
          </NavLink>

          <button
            className={styles.themeBtn}
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          >
            <span className={styles.navIcon}>
              <NavIcon name={theme === 'dark' ? 'sun' : 'moon'} />
            </span>
            <span className={styles.navLabel}>
              {theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
            </span>
          </button>
        </div>

        <div className={styles.userContainer}>
          {showMenu && (
            <>
              <div className={styles.menuBackdrop} onClick={() => setShowMenu(false)} />
              <div className={styles.userMenu}>
                <button onClick={handleLogout} className={styles.menuItemDanger}>
                  <NavIcon name="logout" size={15} />
                  <span className={styles.menuLabel}>Cerrar sesión</span>
                </button>
              </div>
            </>
          )}

          <button
            onClick={() => setShowMenu(!showMenu)}
            className={[styles.userRowButton, showMenu ? styles.userRowButtonActive : ''].filter(Boolean).join(' ')}
          >
            <div className={styles.avatar}>
              {user?.name?.charAt(0).toUpperCase() ?? '?'}
            </div>
            <div className={styles.userInfo}>
              <span className={styles.userName}>{user?.name}</span>
              <span className={styles.userRole}>{user?.role}</span>
            </div>
            <span className={styles.chevron}>{showMenu ? '▾' : '▴'}</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
