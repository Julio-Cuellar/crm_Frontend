export type AppointmentStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED' | 'NO_SHOW';

export interface AppointmentResponse {
  id: string;
  tenantId: string;
  customerId: string;
  serviceId: string | null;
  startAt: string;
  endAt: string;
  status: AppointmentStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  customer?: { id: string; name: string; phone: string; email?: string | null } | null;
  service?: { id: string; name: string; durationMinutes: number; price: number; currency?: string } | null;
}

export interface AppointmentCreateRequest {
  customerId: string;
  serviceId?: string | null;
  startAt: string;
  endAt: string;
  status?: AppointmentStatus;
  notes?: string;
}

export interface AppointmentUpdateRequest {
  serviceId?: string | null;
  startAt?: string;
  endAt?: string;
  status?: AppointmentStatus;
  notes?: string | null;
}
