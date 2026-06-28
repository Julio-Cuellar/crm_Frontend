export type UserRole = 'OWNER' | 'ADMIN' | 'STAFF';

export interface UserResponse {
  id: string;
  tenantId: string;
  email: string;
  name: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
  tenantName: string;
}

export interface VerifyEmailRequest {
  email: string;
  token: string;
}

export interface InvitationDetails {
  email: string;
  tenantName: string;
  role: UserRole;
  token: string;
}

export interface AcceptInvitationRequest {
  token: string;
  name: string;
  password: string;
}
