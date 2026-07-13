import { useMutation, useQueryClient } from '@tanstack/react-query';
import { customersApi } from '../../../api/customers';
import {
  broadcastCustomerPipelineCommitted,
  broadcastCustomerPipelineInvalidate,
  broadcastCustomerPipelineOptimistic,
} from '../../../utils/customerPipelineRealtime';
import type {
  CustomerCreateRequest,
  CustomerResponse,
  CustomerUpdateRequest,
  PipelineStage,
} from '../../../types/customer';

interface UpdatePipelineVars {
  customerId: string;
  pipelineStage: PipelineStage;
  dealValue?: number | null;
  // Índice destino dentro de la columna (reorden Kanban). undefined = no reordenar.
  position?: number;
}

export function useCreateCustomer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CustomerCreateRequest) => customersApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
  });
}

export function useUpdateCustomer(customerId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CustomerUpdateRequest) => customersApi.update(customerId, data),
    onSuccess: (updatedCustomer) => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      queryClient.setQueryData(['customer', customerId], updatedCustomer);
    },
  });
}

export function useDeleteCustomer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (customerId: string) => customersApi.delete(customerId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
  });
}

export function useUpdateCustomerPipeline() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdatePipelineVars) =>
      customersApi.updatePipeline(data.customerId, {
        pipelineStage: data.pipelineStage,
        dealValue: data.dealValue,
        position: data.position,
      }),
    onMutate: async (data) => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: ['customers'] }),
        queryClient.cancelQueries({ queryKey: ['customer', data.customerId] }),
      ]);

      const previousCustomers = queryClient.getQueryData<CustomerResponse[]>(['customers']);
      const previousCustomer = queryClient.getQueryData<CustomerResponse>(['customer', data.customerId]);

      const applyPipelineUpdate = (customer: CustomerResponse): CustomerResponse => ({
        ...customer,
        pipelineStage: data.pipelineStage,
        dealValue: data.dealValue !== undefined ? data.dealValue : customer.dealValue,
        position: data.position !== undefined ? data.position : customer.position,
      });

      queryClient.setQueryData<CustomerResponse[] | undefined>(['customers'], (old) =>
        old?.map((customer) => (customer.id === data.customerId ? applyPipelineUpdate(customer) : customer))
      );

      queryClient.setQueryData<CustomerResponse | undefined>(['customer', data.customerId], (old) =>
        old ? applyPipelineUpdate(old) : old
      );

      broadcastCustomerPipelineOptimistic(data);

      return { previousCustomers, previousCustomer };
    },
    onError: (_err, data, context) => {
      if (context?.previousCustomers) {
        queryClient.setQueryData(['customers'], context.previousCustomers);
      }
      if (context?.previousCustomer) {
        queryClient.setQueryData(['customer', data.customerId], context.previousCustomer);
      }
      broadcastCustomerPipelineInvalidate(data.customerId);
    },
    onSuccess: (updatedCustomer) => {
      queryClient.setQueryData<CustomerResponse[] | undefined>(['customers'], (old) =>
        old?.map((customer) => (customer.id === updatedCustomer.id ? updatedCustomer : customer))
      );
      queryClient.setQueryData(['customer', updatedCustomer.id], updatedCustomer);
      broadcastCustomerPipelineCommitted(updatedCustomer);
    },
    onSettled: (_data, _error, variables) => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      queryClient.invalidateQueries({ queryKey: ['customer', variables.customerId] });
    },
  });
}
