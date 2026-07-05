import { apiClient } from './client';
import type {
  AppointmentResponse,
  AppointmentCreateRequest,
  AppointmentUpdateRequest,
} from '../types/appointment';

export const appointmentsApi = {
  list: (startRange: string, endRange: string) =>
    apiClient
      .get<AppointmentResponse[]>('/appointments/', {
        params: { start_range: startRange, end_range: endRange },
      })
      .then((r) => r.data),

  get: (id: string) =>
    apiClient.get<AppointmentResponse>(`/appointments/${id}`).then((r) => r.data),

  create: (data: AppointmentCreateRequest) =>
    apiClient.post<AppointmentResponse>('/appointments/', data).then((r) => r.data),

  update: (id: string, data: AppointmentUpdateRequest) =>
    apiClient.put<AppointmentResponse>(`/appointments/${id}`, data).then((r) => r.data),

  delete: (id: string) =>
    apiClient.delete<{ success: boolean; message: string }>(`/appointments/${id}`).then((r) => r.data),
};
