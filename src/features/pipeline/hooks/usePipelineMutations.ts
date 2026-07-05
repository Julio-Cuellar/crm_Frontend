import { useMutation, useQueryClient } from '@tanstack/react-query';
import { customersApi } from '../../../api/customers';
import type { CustomerResponse, PipelineStage } from '../../../types/customer';

interface UpdatePipelineVars {
  customerId: string;
  pipelineStage: PipelineStage;
  dealValue?: number | null;
}

export function useUpdateCustomerPipeline() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdatePipelineVars) =>
      customersApi.updatePipeline(data.customerId, {
        pipelineStage: data.pipelineStage,
        dealValue: data.dealValue,
      }),
    onMutate: async (data) => {
      await queryClient.cancelQueries({ queryKey: ['customers'] });
      const previous = queryClient.getQueryData<CustomerResponse[]>(['customers']);

      queryClient.setQueryData<CustomerResponse[]>(['customers'], (old = []) =>
        old.map((c) =>
          c.id === data.customerId
            ? {
                ...c,
                pipelineStage: data.pipelineStage,
                dealValue: data.dealValue !== undefined ? data.dealValue : c.dealValue,
              }
            : c
        )
      );

      return { previous };
    },
    onError: (_err, _data, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['customers'], context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
  });
}
