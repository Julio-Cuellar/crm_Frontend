export type LeadStatus =
  | 'NEW'
  | 'CONTACTED'
  | 'APPOINTMENT_SCHEDULED'
  | 'APPOINTMENT_CONFIRMED'
  | 'RECURRING_CLIENT'
  | 'INACTIVE'
  | 'BLOCKED';

export type PipelineStage = 'NEW' | 'CONTACTED' | 'PROPOSAL' | 'WON' | 'LOST';

export interface CustomerResponse {
  id: string;
  tenantId: string;
  phone: string;
  name: string | null;
  email: string | null;
  leadStatus: LeadStatus;
  pipelineStage: PipelineStage;
  dealValue: number | null;
  position: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerPipelineUpdateRequest {
  pipelineStage: PipelineStage;
  dealValue?: number | null;
  position?: number;
}

export interface CustomerCreateRequest {
  phone: string;
  name?: string;
  email?: string;
  leadStatus?: LeadStatus;
}

export interface CustomerUpdateRequest {
  name?: string;
  email?: string | null;
  leadStatus?: LeadStatus;
  isActive?: boolean;
}

export interface CustomerUpsertRequest {
  phone: string;
  name?: string;
  email?: string;
}
