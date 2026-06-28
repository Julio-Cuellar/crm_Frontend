export type TicketCategory = 'TECHNICAL' | 'BILLING' | 'INQUIRY' | 'COMPLAINT';
export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface TicketResponse {
  id: string;
  tenantId: string;
  customerId: string;
  title: string;
  description: string | null;
  category: TicketCategory;
  status: TicketStatus;
  priority: TicketPriority;
  assignedTo: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TicketCreateRequest {
  customerId: string;
  title: string;
  description?: string;
  category?: TicketCategory;
  priority?: TicketPriority;
}

export interface TicketUpdateRequest {
  title?: string;
  description?: string;
  category?: TicketCategory;
  status?: TicketStatus;
  priority?: TicketPriority;
  assignedTo?: string | null;
}
