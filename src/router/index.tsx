import { createBrowserRouter, Navigate } from 'react-router-dom';
import { ROUTES } from './routes';
import { ProtectedRoute } from './ProtectedRoute';
import { PublicOnlyRoute } from './PublicOnlyRoute';

import { LoginPage } from '../features/auth/pages/LoginPage';
import { RegisterPage } from '../features/auth/pages/RegisterPage';
import { VerifyEmailPage } from '../features/auth/pages/VerifyEmailPage';
import { AcceptInvitationPage } from '../features/auth/pages/AcceptInvitationPage';

import { OnboardingPage } from '../features/onboarding/pages/OnboardingPage';

import { AppShell } from '../components/layout/AppShell/AppShell';
import { InboxPage } from '../features/inbox/pages/InboxPage';
import { DashboardPage } from '../features/dashboard/pages/DashboardPage';
import { AgendaPage } from '../features/agenda/pages/AgendaPage';
import { PipelinePage } from '../features/pipeline/pages/PipelinePage';
import { CustomersPage } from '../features/customers/pages/CustomersPage';
import { CustomerDetailPage } from '../features/customers/pages/CustomerDetailPage';
import { SettingsPage } from '../features/settings/pages/SettingsPage';

import { AuthInitWrapper } from './AuthInitWrapper';

export const router = createBrowserRouter([
  {
    element: <AuthInitWrapper />,
    children: [
      {
        element: <PublicOnlyRoute />,
        children: [
          { path: ROUTES.LOGIN, element: <LoginPage /> },
          { path: ROUTES.REGISTER, element: <RegisterPage /> },
          { path: ROUTES.VERIFY_EMAIL, element: <VerifyEmailPage /> },
        ],
      },
      {
        path: ROUTES.ACCEPT_INVITATION,
        element: <AcceptInvitationPage />,
      },
      {
        element: <ProtectedRoute />,
        children: [
          {
            path: ROUTES.ONBOARDING,
            element: <OnboardingPage />,
          },
          {
            element: <AppShell />,
            children: [
              { path: ROUTES.INBOX, element: <InboxPage /> },
              { path: ROUTES.DASHBOARD, element: <DashboardPage /> },
              { path: ROUTES.AGENDA, element: <AgendaPage /> },
              { path: ROUTES.PIPELINE, element: <PipelinePage /> },
              { path: ROUTES.CUSTOMERS, element: <CustomersPage /> },
              { path: ROUTES.CUSTOMER_DETAIL, element: <CustomerDetailPage /> },
              { path: ROUTES.SETTINGS, element: <SettingsPage /> },
              { path: ROUTES.SETTINGS_BUSINESS, element: <SettingsPage /> },
              { path: ROUTES.SETTINGS_TEAM, element: <SettingsPage /> },
              { path: ROUTES.SETTINGS_SERVICES, element: <SettingsPage /> },
              { path: ROUTES.SETTINGS_WHATSAPP, element: <SettingsPage /> },
              { path: ROUTES.SETTINGS_BILLING, element: <SettingsPage /> },
              { path: ROUTES.SETTINGS_ASSISTANT, element: <SettingsPage /> },
            ],
          },
        ],
      },
      {
        path: '/',
        element: <ProtectedRoute />,
        children: [{ index: true, element: <DashboardRedirect /> }],
      },
    ],
  },
]);

function DashboardRedirect() {
  return <Navigate to={ROUTES.DASHBOARD} replace />;
}
