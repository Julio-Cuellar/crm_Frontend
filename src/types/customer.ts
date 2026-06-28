export type LeadStatus = 'NEW' | 'ACTIVE' | 'INACTIVE' | 'BLOCKED';

export interface CustomerResponse {
  id: string;
  tenantId: string;
  phone: string;
  name: string | null;
  email: string | null;
  leadStatus: LeadStatus;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerCreateRequest {
  phone: string;
  name?: string;
  email?: string;
  leadStatus?: LeadStatus;
}

export interface CustomerUpdateRequest {
  name?: string;
  email?: string;
  leadStatus?: LeadStatus;
  isActive?: boolean;
}

export interface CustomerUpsertRequest {
  phone: string;
  name?: string;
  email?: string;
}
