import { apiClient } from './client';
import type {
  LoginRequest,
  RegisterRequest,
  TokenResponse,
  UserResponse,
  VerifyEmailRequest,
  InvitationDetails,
  AcceptInvitationRequest,
} from '../types/auth';

export const authApi = {
  login: (data: LoginRequest) =>
    apiClient.post<TokenResponse>('/auth/login', data).then((r) => r.data),

  register: (data: RegisterRequest) =>
    apiClient.post<void>('/auth/register', data).then((r) => r.data),

  verifyEmail: (data: VerifyEmailRequest) =>
    apiClient.post<void>('/auth/verify', data).then((r) => r.data),

  logout: () =>
    apiClient.post<void>('/auth/logout').then((r) => r.data),

  me: () =>
    apiClient.get<UserResponse>('/auth/me').then((r) => r.data),

  getInvitationDetails: (token: string) =>
    apiClient.get<InvitationDetails>(`/auth/invitations/${token}`).then((r) => r.data),

  acceptInvitation: (data: AcceptInvitationRequest) =>
    apiClient.post<TokenResponse>('/auth/invitations/accept', data).then((r) => r.data),
};
