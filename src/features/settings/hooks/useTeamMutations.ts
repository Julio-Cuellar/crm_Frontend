import { useMutation, useQueryClient } from '@tanstack/react-query';
import { usersApi } from '../../../api/users';
import type { InviteUserRequest } from '../../../types/user';

export function useInviteUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: InviteUserRequest) => usersApi.invite(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['team'] });
    },
  });
}
