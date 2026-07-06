import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { CustomerResponse } from '../../../types/customer';
import {
  subscribeCustomerPipelineEvents,
  type CustomerPipelineOptimisticEvent,
} from '../../../utils/customerPipelineRealtime';

function applyOptimisticPipelineUpdate(
  customer: CustomerResponse,
  event: CustomerPipelineOptimisticEvent
): CustomerResponse {
  return {
    ...customer,
    pipelineStage: event.pipelineStage,
    dealValue: event.dealValue !== undefined ? event.dealValue : customer.dealValue,
  };
}

export function useCustomerPipelineRealtimeSync() {
  const queryClient = useQueryClient();

  useEffect(() => {
    return subscribeCustomerPipelineEvents((event) => {
      if (event.type === 'customer.pipeline.optimistic') {
        queryClient.setQueryData<CustomerResponse[] | undefined>(['customers'], (old) =>
          old?.map((customer) =>
            customer.id === event.customerId ? applyOptimisticPipelineUpdate(customer, event) : customer
          )
        );

        queryClient.setQueryData<CustomerResponse | undefined>(['customer', event.customerId], (old) =>
          old ? applyOptimisticPipelineUpdate(old, event) : old
        );
      }

      if (event.type === 'customer.pipeline.committed') {
        queryClient.setQueryData<CustomerResponse[] | undefined>(['customers'], (old) =>
          old?.map((customer) => (customer.id === event.customer.id ? event.customer : customer))
        );
        queryClient.setQueryData(['customer', event.customer.id], event.customer);
      }

      if (event.type === 'customer.pipeline.invalidate') {
        queryClient.invalidateQueries({ queryKey: ['customers'] });
        queryClient.invalidateQueries({ queryKey: ['customer', event.customerId] });
      }
    });
  }, [queryClient]);
}
