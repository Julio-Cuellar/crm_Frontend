import { apiClient } from './client';

export interface KPIModel {
  label: string;
  value: string;
  delta: string;
  direction: 'up' | 'down' | 'neutral';
  is_alert?: boolean;
}

export interface AppointmentItem {
  id: string;
  time: string;
  name: string;
  detail: string;
  status: 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
  platform: 'whatsapp' | 'instagram';
}

export interface BotActivityItem {
  id: string;
  time: string;
  message: string;
  status: 'success' | 'warning' | 'info';
}

export interface ReminderItem {
  id: string;
  time: string;
  name: string;
  status: 'sent' | 'failed' | 'pending';
  error_message?: string;
}

export interface PipelineStageSummary {
  stage: string;
  count: number;
  value: number;
  color: string;
}

export interface FollowupItem {
  id: string;
  name: string;
  detail: string;
  days_inactive: number;
  urgency: 'ok' | 'warm' | 'hot';
  platform: 'whatsapp' | 'instagram';
}

export interface TeamMemberSummary {
  id: string;
  name: string;
  role: 'AGENT' | 'REP';
  channel?: string;
  appointments_today?: number;
  leads_active?: number;
  pipeline_value?: number;
  followups_due?: number;
  messages_today: number;
  status: 'active' | 'idle';
}

export interface DashboardServicesResponse {
  mode: 'SERVICES';
  kpis: KPIModel[];
  appointments: AppointmentItem[];
  bot_activity: BotActivityItem[];
  reminders: ReminderItem[];
  has_failed_reminders: boolean;
  team_summary?: TeamMemberSummary[];
}

export interface DashboardSalesResponse {
  mode: 'SALES';
  kpis: KPIModel[];
  pipeline_summary: PipelineStageSummary[];
  followups: FollowupItem[];
  bot_activity: BotActivityItem[];
  team_summary?: TeamMemberSummary[];
}

export type DashboardResponse = DashboardServicesResponse | DashboardSalesResponse;

export const dashboardApi = {
  getStats: (mode?: 'SERVICES' | 'SALES', accountType?: string) =>
    apiClient
      .get<DashboardResponse>('/dashboard/stats', { params: { mode, account_type: accountType } })
      .then((r) => r.data),
};
