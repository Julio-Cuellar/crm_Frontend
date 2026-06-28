import { apiClient } from './client';
import type {
  ServiceResponse,
  ServiceCreateRequest,
  ServiceUpdateRequest,
} from '../types/service';

export const servicesApi = {
  list: (onlyActive = false) =>
    apiClient
      .get<ServiceResponse[]>('/services/', { params: { only_active: onlyActive } })
      .then((r) => r.data),

  get: (serviceId: string) =>
    apiClient.get<ServiceResponse>(`/services/${serviceId}`).then((r) => r.data),

  create: (data: ServiceCreateRequest) =>
    apiClient.post<ServiceResponse>('/services/', data).then((r) => r.data),

  update: (serviceId: string, data: ServiceUpdateRequest) =>
    apiClient.put<ServiceResponse>(`/services/${serviceId}`, data).then((r) => r.data),

  deactivate: (serviceId: string) =>
    apiClient.put<ServiceResponse>(`/services/${serviceId}`, { isActive: false }).then((r) => r.data),

  delete: (serviceId: string) =>
    apiClient.delete<void>(`/services/${serviceId}`).then((r) => r.data),
};
