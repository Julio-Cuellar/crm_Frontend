import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ticketsApi } from '../../../api/tickets';
import type { TicketCreateRequest, TicketUpdateRequest } from '../../../types/ticket';

export function useCreateTicket(customerId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: TicketCreateRequest) => ticketsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tickets', customerId] });
    },
  });
}

export function useUpdateTicket(customerId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ ticketId, data }: { ticketId: string; data: TicketUpdateRequest }) =>
      ticketsApi.update(ticketId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tickets', customerId] });
    },
  });
}
