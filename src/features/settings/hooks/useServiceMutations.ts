import { useMutation, useQueryClient } from '@tanstack/react-query';
import { servicesApi } from '../../../api/services';
import type { ServiceCreateRequest, ServiceUpdateRequest } from '../../../types/service';

export function useCreateService() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: ServiceCreateRequest) => servicesApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
    },
  });
}

export function useUpdateService(serviceId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: ServiceUpdateRequest) => servicesApi.update(serviceId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
    },
  });
}

export function useDeleteService() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (serviceId: string) => servicesApi.delete(serviceId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
    },
  });
}
