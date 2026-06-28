import { create } from 'zustand';
import type { TenantResponse } from '../types/tenant';

interface TenantState {
  tenant: TenantResponse | null;
  setTenant: (tenant: TenantResponse) => void;
  clearTenant: () => void;
}

export const useTenantStore = create<TenantState>((set) => ({
  tenant: null,
  setTenant: (tenant) => set({ tenant }),
  clearTenant: () => set({ tenant: null }),
}));
