import { apiClient } from './client';
import type { UserListItem, InviteUserRequest, CreateUserRequest } from '../types/user';
import type { UserResponse } from '../types/auth';

export const usersApi = {
  list: () =>
    apiClient.get<UserListItem[]>('/users/').then((r) => r.data),

  get: (userId: string) =>
    apiClient.get<UserListItem>(`/users/${userId}`).then((r) => r.data),

  invite: (data: InviteUserRequest) =>
    apiClient.post<void>('/users/invite', data).then((r) => r.data),

  create: (tenantId: string, data: CreateUserRequest) =>
    apiClient.post<UserResponse>(`/users/${tenantId}`, data).then((r) => r.data),
};
