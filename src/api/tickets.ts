import { apiClient } from './client';
import type { TicketResponse, TicketCreateRequest, TicketUpdateRequest } from '../types/ticket';

export const ticketsApi = {
  listByCustomer: (customerId: string) =>
    apiClient.get<TicketResponse[]>(`/tickets/customer/${customerId}`).then((r) => r.data),

  create: (data: TicketCreateRequest) =>
    apiClient.post<TicketResponse>('/tickets/', data).then((r) => r.data),

  update: (ticketId: string, data: TicketUpdateRequest) =>
    apiClient.put<TicketResponse>(`/tickets/${ticketId}`, data).then((r) => r.data),
};
