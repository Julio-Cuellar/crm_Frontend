import { apiClient } from './client';
import type { TenantResponse, TenantUpdateRequest } from '../types/tenant';

export const tenantsApi = {
  get: (tenantId: string) =>
    apiClient.get<TenantResponse>(`/tenants/${tenantId}`).then((r) => r.data),

  update: (tenantId: string, data: TenantUpdateRequest) =>
    apiClient.put<TenantResponse>(`/tenants/${tenantId}`, data).then((r) => r.data),

  getWhatsAppConfig: () =>
    apiClient.get<{ phoneNumberId: string | null; whatsappApiToken: string | null; metaAppSecret: string | null }>('/tenants/me/whatsapp').then((r) => r.data),

  updateWhatsAppConfig: (data: { phoneNumberId: string | null; whatsappApiToken: string | null; metaAppSecret: string | null }) =>
    apiClient.put<{ phoneNumberId: string | null; whatsappApiToken: string | null; metaAppSecret: string | null }>('/tenants/me/whatsapp', data).then((r) => r.data),

  updateAIConfig: (tenantId: string, systemPrompt: string | null) =>
    apiClient.patch<{ tenantId: string; systemPrompt: string | null; updatedAt: string }>(`/tenants/${tenantId}/ai-config`, { systemPrompt }).then((r) => r.data),
};
