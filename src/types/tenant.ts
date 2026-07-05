export type TenantMode = 'SERVICES' | 'SALES';
export type TenantAccountType = 'INDIVIDUAL' | 'BUSINESS' | 'TEAM';

export interface TenantResponse {
  id: string;
  name: string;
  slug: string;
  phoneNumberId: string | null;
  timezone: string;
  locale: string;
  mode: TenantMode;
  accountType: TenantAccountType;
  enabledModules: TenantMode[];
  isActive: boolean;
  aiSystemPrompt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TenantUpdateRequest {
  name: string;
  slug: string;
  phoneNumberId?: string | null;
  timezone?: string;
  locale?: string;
  mode?: TenantMode;
  accountType?: TenantAccountType;
  enabledModules?: TenantMode[];
}
