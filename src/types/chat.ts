export interface ChatResponse {
  id: string;
  tenantId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  platform: 'WHATSAPP' | 'INSTAGRAM';
  externalThreadId: string | null;
  status: 'ACTIVE' | 'ARCHIVED';
  customerEmail: string | null;
  leadStatus: string;
  automationMode: 'AUTOMATED' | 'HUMAN';
  lastMessagePreview: string | null;
  lastMessageType: 'TEXT' | 'IMAGE' | 'AUDIO' | 'DOCUMENT' | 'LOCATION' | null;
  createdAt: string;
  lastMessageAt: string;
}

export interface MessageResponse {
  id: string;
  historyChatId: string;
  direction: 'INBOUND' | 'OUTBOUND';
  type: 'TEXT' | 'IMAGE' | 'AUDIO' | 'DOCUMENT' | 'LOCATION';
  content: string;
  mediaUrl: string | null;
  externalId: string | null;
  sentAt: string;
  status: 'SENT' | 'DELIVERED' | 'READ' | 'FAILED';
}

export interface SendMessageRequest {
  content: string;
  type?: 'TEXT' | 'IMAGE' | 'AUDIO' | 'DOCUMENT' | 'LOCATION';
  mediaUrl?: string | null;
}
