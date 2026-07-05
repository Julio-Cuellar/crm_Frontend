import { apiClient } from './client';
import type {
  CustomerResponse,
  CustomerCreateRequest,
  CustomerUpdateRequest,
  CustomerUpsertRequest,
  CustomerPipelineUpdateRequest,
} from '../types/customer';

export const customersApi = {
  list: () =>
    apiClient.get<CustomerResponse[]>('/customers/').then((r) => r.data),

  get: (customerId: string) =>
    apiClient.get<CustomerResponse>(`/customers/${customerId}`).then((r) => r.data),

  create: (data: CustomerCreateRequest) =>
    apiClient.post<CustomerResponse>('/customers/', data).then((r) => r.data),

  update: (customerId: string, data: CustomerUpdateRequest) =>
    apiClient.put<CustomerResponse>(`/customers/${customerId}`, data).then((r) => r.data),

  upsert: (data: CustomerUpsertRequest) =>
    apiClient.post<CustomerResponse>('/customers/upsert', data).then((r) => r.data),

  updatePipeline: (customerId: string, data: CustomerPipelineUpdateRequest) =>
    apiClient.patch<CustomerResponse>(`/customers/${customerId}/pipeline`, data).then((r) => r.data),

  delete: (customerId: string) =>
    apiClient.delete<void>(`/customers/${customerId}`).then((r) => r.data),
};
