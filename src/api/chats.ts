import { apiClient } from './client';
import type { ChatResponse, MessageResponse, SendMessageRequest } from '../types/chat';

export const chatsApi = {
  listChats: () =>
    apiClient.get<ChatResponse[]>('/chats').then((r) => r.data),

  getChatMessages: (customerId: string) =>
    apiClient.get<MessageResponse[]>(`/chats/${customerId}/messages`).then((r) => r.data),

  sendMessage: (customerId: string, data: SendMessageRequest) =>
    apiClient.post<MessageResponse>(`/chats/${customerId}/messages`, data).then((r) => r.data),

  simulateIncomingMessage: (customerId: string, content: string) =>
    apiClient.post<MessageResponse>(`/chats/${customerId}/incoming`, { content }).then((r) => r.data),

  updateAutomationMode: (customerId: string, mode: 'AUTOMATED' | 'HUMAN') =>
    apiClient.patch<{ customerId: string; automationMode: string; updatedAt: string }>(`/chats/${customerId}/mode`, { mode }).then((r) => r.data),
};
