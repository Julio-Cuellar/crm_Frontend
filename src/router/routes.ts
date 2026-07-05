export const ROUTES = {
  // Public
  LOGIN: '/login',
  REGISTER: '/register',
  VERIFY_EMAIL: '/verify',
  ACCEPT_INVITATION: '/invite/:token',

  // Onboarding
  ONBOARDING: '/onboarding',
  ONBOARDING_STEP: '/onboarding/:step',

  // App (protected)
  APP: '/app',
  INBOX: '/app/inbox',
  DASHBOARD: '/app/dashboard',
  AGENDA: '/app/agenda',
  PIPELINE: '/app/pipeline',
  CUSTOMERS: '/app/customers',
  CUSTOMER_DETAIL: '/app/customers/:customerId',
  SETTINGS: '/app/settings',
  SETTINGS_BUSINESS: '/app/settings/business',
  SETTINGS_TEAM: '/app/settings/team',
  SETTINGS_SERVICES: '/app/settings/services',
  SETTINGS_WHATSAPP: '/app/settings/whatsapp',
  SETTINGS_BILLING: '/app/settings/billing',
  SETTINGS_ASSISTANT: '/app/settings/assistant',
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];
