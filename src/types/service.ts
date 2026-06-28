export interface ServiceResponse {
  id: string;
  tenantId: string;
  name: string;
  description: string | null;
  duration: number;
  price: number;
  currency: string;
  isActive: boolean;
  createdAt: string;
}

export interface ServiceCreateRequest {
  name: string;
  description?: string;
  duration: number;
  price: number;
  currency?: string;
}

export interface ServiceUpdateRequest {
  name?: string;
  description?: string;
  duration?: number;
  price?: number;
  currency?: string;
  isActive?: boolean;
}
