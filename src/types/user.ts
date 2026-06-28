import type { UserRole } from './auth';

export interface UserListItem {
  id: string;
  tenantId: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

export interface InviteUserRequest {
  email: string;
  role: UserRole;
}

export interface CreateUserRequest {
  email: string;
  password: string;
  fullName: string;
  role: UserRole;
}
