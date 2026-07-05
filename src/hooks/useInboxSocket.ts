import { useEffect, useRef, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../stores/authStore';

// Use the same base as the REST API client so we bypass the Vite proxy rewrite
const HTTP_BASE = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000/api/v1';
const WS_BASE   = HTTP_BASE.replace(/^http/, 'ws');

interface WsEvent {
  type: 'new_message' | 'message_status' | 'agent_typing' | 'automation_mode_changed';
  customerId?: string;
  customerName?: string;
  preview?: string;
  lastMessageAt?: string;
  externalId?: string;
  status?: string;
  agentName?: string;
  mode?: 'AUTOMATED' | 'HUMAN';
}

interface UseInboxSocketOptions {
  selectedCustomerId: string | null;
  onUnreadMessage?: (customerId: string, preview: string) => void;
}

const BASE_DELAY = 1_000;
const MAX_DELAY  = 30_000;

export function useInboxSocket({ selectedCustomerId, onUnreadMessage }: UseInboxSocketOptions) {
  const queryClient  = useQueryClient();
  const accessToken  = useAuthStore((s) => s.accessToken);
  const wsRef        = useRef<WebSocket | null>(null);
  const retryDelay   = useRef(BASE_DELAY);
  const unmounted    = useRef(false);

  // Referencia estable al chat activo para usarla dentro del handler sin recrear el efecto
  const selectedRef  = useRef(selectedCustomerId);
  selectedRef.current = selectedCustomerId;

  const connect = useCallback(() => {
    if (!accessToken || unmounted.current) return;

    const url = `${WS_BASE}/ws/inbox?token=${accessToken}`;
    const ws  = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      retryDelay.current = BASE_DELAY;
    };

    ws.onmessage = (e: MessageEvent) => {
      let event: WsEvent;
      try {
        event = JSON.parse(e.data);
      } catch {
        return;
      }

      if (event.type === 'new_message' && event.customerId) {
        // Siempre refrescar la lista de chats (orden + preview)
        queryClient.invalidateQueries({ queryKey: ['chats'] });

        if (event.customerId === selectedRef.current) {
          // El chat activo recibe los mensajes directamente
          queryClient.invalidateQueries({ queryKey: ['messages', event.customerId] });
        } else {
          // Chat en segundo plano — avisar para badge de no leído
          onUnreadMessage?.(event.customerId, event.preview ?? '');
        }
      }

      if (event.type === 'automation_mode_changed' && event.customerId) {
        queryClient.invalidateQueries({ queryKey: ['chats'] });
        if (event.customerId === selectedRef.current) {
          queryClient.invalidateQueries({ queryKey: ['messages', event.customerId] });
        }
      }

      if (event.type === 'message_status' && event.externalId) {
        // Actualizar los ticks ✓ / ✓✓ del chat activo
        queryClient.invalidateQueries({ queryKey: ['messages', selectedRef.current] });
      }
    };

    ws.onclose = () => {
      if (unmounted.current) return;
      const delay = retryDelay.current;
      retryDelay.current = Math.min(delay * 2, MAX_DELAY);
      setTimeout(connect, delay);
    };

    ws.onerror = () => {
      ws.close();
    };
  }, [accessToken, queryClient, onUnreadMessage]);

  useEffect(() => {
    unmounted.current = false;
    connect();
    return () => {
      unmounted.current = true;
      wsRef.current?.close();
    };
  }, [connect]);

  const sendTyping = useCallback((customerId: string) => {
    const ws = wsRef.current;
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'typing', customerId }));
    }
  }, []);

  return { sendTyping };
}
