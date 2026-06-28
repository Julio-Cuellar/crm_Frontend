import { useMutation, useQueryClient } from '@tanstack/react-query';
import { tenantsApi } from '../../../api/tenants';
import { useTenantStore } from '../../../stores/tenantStore';
import { useAuthStore } from '../../../stores/authStore';
import type { TenantUpdateRequest } from '../../../types/tenant';

export function useUpdateTenant() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const setTenant = useTenantStore((s) => s.setTenant);

  return useMutation({
    mutationFn: (data: TenantUpdateRequest) =>
      tenantsApi.update(user!.tenantId, data),
    onSuccess: (updatedTenant) => {
      setTenant(updatedTenant);
      queryClient.setQueryData(['tenant', user?.tenantId], updatedTenant);
    },
  });
}
