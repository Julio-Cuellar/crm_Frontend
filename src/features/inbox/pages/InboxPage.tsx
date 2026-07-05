import { useState, useEffect, useRef, useCallback, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { chatsApi } from '../../../api/chats';
import { customersApi } from '../../../api/customers';
import { useInboxSocket } from '../../../hooks/useInboxSocket';

const LEAD_STATUS_LABELS: Record<string, string> = {
  NEW: 'Nuevo Lead',
  CONTACTED: 'En Conversación',
  APPOINTMENT_SCHEDULED: 'Cita Agendada',
  APPOINTMENT_CONFIRMED: 'Cita Confirmada',
  RECURRING_CLIENT: 'Recurrente',
  INACTIVE: 'Inactivo',
  BLOCKED: 'Bloqueado',
};
import { Spinner } from '../../../components/ui/Spinner/Spinner';
import { getErrorMessage } from '../../../utils/errorMessage';
import styles from './InboxPage.module.css';

export function InboxPage() {
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(
    searchParams.get('customerId')
  );
  const [messageText, setMessageText] = useState('');
  const [unreadIds, setUnreadIds] = useState<Set<string>>(new Set());
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Callback estable para marcar chats con mensajes no leídos
  const handleUnreadMessage = useCallback((customerId: string) => {
    setUnreadIds((prev) => new Set(prev).add(customerId));
  }, []);

  // Conexión WebSocket — reemplaza refetchInterval
  const { sendTyping } = useInboxSocket({
    selectedCustomerId,
    onUnreadMessage: handleUnreadMessage,
  });

  // Lista de chats — sin polling, el WS invalida esta query cuando llega un mensaje
  const { data: chats = [], isLoading: isLoadingChats } = useQuery({
    queryKey: ['chats'],
    queryFn: chatsApi.listChats,
  });

  // Mensajes del chat activo — sin polling
  const { data: messages = [], isLoading: isLoadingMessages } = useQuery({
    queryKey: ['messages', selectedCustomerId],
    queryFn: () => chatsApi.getChatMessages(selectedCustomerId!),
    enabled: !!selectedCustomerId,
  });

  // Envío de mensaje
  const sendMessageMutation = useMutation({
    mutationFn: (data: { customerId: string; content: string }) =>
      chatsApi.sendMessage(data.customerId, { content: data.content }),
    onSuccess: (newMsg) => {
      queryClient.setQueryData<typeof messages>(['messages', selectedCustomerId], (old = []) => [
        ...old,
        newMsg,
      ]);
      queryClient.invalidateQueries({ queryKey: ['chats'] });
      setMessageText('');
    },
  });

  // Mutación para alternar modo de automatización
  const toggleModeMutation = useMutation({
    mutationFn: (data: { customerId: string; mode: 'AUTOMATED' | 'HUMAN' }) =>
      chatsApi.updateAutomationMode(data.customerId, data.mode),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chats'] });
    },
  });

  // Mutación para actualizar lead status
  const updateStatusMutation = useMutation({
    mutationFn: (data: { customerId: string; status: string }) => {
      return customersApi.update(data.customerId, {
        name: activeChat?.customerName ?? '',
        email: activeChat?.customerEmail ?? null,
        leadStatus: data.status as any,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chats'] });
    },
  });

  function handleToggleAutomationMode() {
    if (!activeChat) return;
    const newMode = activeChat.automationMode === 'AUTOMATED' ? 'HUMAN' : 'AUTOMATED';
    toggleModeMutation.mutate({ customerId: activeChat.customerId, mode: newMode });
  }

  function handleLeadStatusChange(e: React.ChangeEvent<HTMLSelectElement>) {
    if (!activeChat) return;
    updateStatusMutation.mutate({ customerId: activeChat.customerId, status: e.target.value });
  }

  // Auto-scroll al recibir o enviar mensajes
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Limpiar badge de no leído al seleccionar un chat
  function selectChat(customerId: string) {
    setSelectedCustomerId(customerId);
    setUnreadIds((prev) => {
      const next = new Set(prev);
      next.delete(customerId);
      return next;
    });
  }

  function handleSendMessage(e: FormEvent) {
    e.preventDefault();
    if (!messageText.trim() || !selectedCustomerId) return;
    sendMessageMutation.mutate({ customerId: selectedCustomerId, content: messageText.trim() });
  }

  // Notificar "typing" al servidor con debounce implícito (el hook lo manda por WS)
  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    setMessageText(e.target.value);
    if (selectedCustomerId && e.target.value.trim()) {
      sendTyping(selectedCustomerId);
    }
  }

  const activeChat = chats.find((c) => c.customerId === selectedCustomerId);

  function formatTime(isoString: string) {
    try {
      return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  }

  function getInitials(name: string) {
    return name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  }

  return (
    <div className={styles.container}>
      {/* Lista de chats */}
      <aside className={styles.sidebar}>
        <header className={styles.sidebarHeader}>
          <h1 className={styles.sidebarTitle}>Mensajes</h1>
        </header>

        {isLoadingChats ? (
          <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Spinner size="md" />
          </div>
        ) : chats.length === 0 ? (
          <div className={styles.emptyChatState}>
            <span className={styles.emptyIcon}>💬</span>
            <p>No hay conversaciones activas.</p>
          </div>
        ) : (
          <div className={styles.chatList}>
            {chats.map((chat) => (
              <button
                key={chat.id}
                onClick={() => selectChat(chat.customerId)}
                className={[
                  styles.chatItem,
                  selectedCustomerId === chat.customerId ? styles.chatItemActive : '',
                  unreadIds.has(chat.customerId) ? styles.chatItemUnread : '',
                ].filter(Boolean).join(' ')}
              >
                <div className={styles.avatar}>{getInitials(chat.customerName)}</div>
                <div className={styles.chatInfo}>
                  <div className={styles.chatHeaderRow}>
                    <span className={styles.customerName}>{chat.customerName}</span>
                    <div className={styles.chatMeta}>
                      {unreadIds.has(chat.customerId) && (
                        <span className={styles.unreadDot} />
                      )}
                      <span className={styles.time}>{formatTime(chat.lastMessageAt)}</span>
                    </div>
                  </div>
                  <span className={styles.lastMessage}>
                    {chat.lastMessagePreview || chat.customerPhone}
                  </span>
                  <div className={styles.badgeRow}>
                    <span className={`${styles.statusBadge} ${styles[`status_${chat.leadStatus}`]}`}>
                      {LEAD_STATUS_LABELS[chat.leadStatus] || chat.leadStatus}
                    </span>
                    <span className={`${styles.modeBadge} ${styles[`mode_${chat.automationMode}`]}`}>
                      {chat.automationMode === 'AUTOMATED' ? '🤖 Bot' : '👤 Manual'}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </aside>

      {/* Área de chat */}
      <section className={styles.chatArea}>
        {activeChat ? (
          <>
            <header className={styles.chatHeader}>
              <div className={styles.headerInfo}>
                <span className={styles.headerName}>{activeChat.customerName}</span>
                <span className={styles.headerStatus}>
                  <span className={styles.statusDot} /> Activo • {activeChat.platform}
                </span>
              </div>
            </header>

            <div className={styles.messagesContainer}>
              {isLoadingMessages ? (
                <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                  <Spinner size="md" />
                </div>
              ) : messages.length === 0 ? (
                <div className={styles.emptyChatState}>
                  <span className={styles.emptyIcon}>💬</span>
                  <p className={styles.emptyTitle}>Conversación vacía</p>
                  <p className={styles.emptyDesc}>Envía un mensaje para comenzar la conversación.</p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isOutbound = msg.direction === 'OUTBOUND';
                  return (
                    <div
                      key={msg.id}
                      className={[
                        styles.messageRow,
                        isOutbound ? styles.messageOutbound : styles.messageInbound,
                      ].join(' ')}
                    >
                      <div className={[
                        styles.bubble,
                        isOutbound ? styles.bubbleOutbound : styles.bubbleInbound,
                      ].join(' ')}>
                        {msg.content}
                        <div className={styles.bubbleMeta}>
                          <span>{formatTime(msg.sentAt)}</span>
                          {isOutbound && (
                            <span className={styles.checkMark}>
                              {msg.status === 'READ' ? '✓✓' : msg.status === 'DELIVERED' ? '✓✓' : '✓'}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className={styles.inputContainer}>
              <form className={styles.inputForm} onSubmit={handleSendMessage}>
                <input
                  type="text"
                  placeholder="Escribe un mensaje..."
                  className={styles.textInput}
                  value={messageText}
                  onChange={handleInputChange}
                  disabled={sendMessageMutation.isPending}
                  autoFocus
                />
                <button
                  type="submit"
                  className={styles.sendButton}
                  disabled={!messageText.trim() || sendMessageMutation.isPending}
                >
                  {sendMessageMutation.isPending ? <Spinner size="sm" /> : '✈️'}
                </button>
              </form>
              {sendMessageMutation.isError && (
                <p className={styles.sendError}>{getErrorMessage(sendMessageMutation.error)}</p>
              )}
            </div>
          </>
        ) : (
          <div className={styles.emptyChatState}>
            <span className={styles.emptyIcon}>💬</span>
            <h2 className={styles.emptyTitle}>Selecciona un chat</h2>
            <p className={styles.emptyDesc}>
              Elige una conversación de la lista lateral para ver el historial y responder.
            </p>
          </div>
        )}
      </section>

      {/* Panel de detalle de cliente */}
      {activeChat && (
        <aside className={styles.detailPanel}>
          <div className={styles.detailHeader}>
            <div className={styles.detailAvatar}>
              {getInitials(activeChat.customerName)}
            </div>
            <h2 className={styles.detailName}>{activeChat.customerName}</h2>
            <span className={styles.detailPhone}>{activeChat.customerPhone}</span>
            {activeChat.customerEmail && (
              <span className={styles.detailEmail}>{activeChat.customerEmail}</span>
            )}
          </div>

          <div className={styles.detailSection}>
            <span className={styles.detailLabel}>Automatización</span>
            <div className={styles.toggleContainer}>
              <label className={styles.toggleSwitch}>
                <input
                  type="checkbox"
                  checked={activeChat.automationMode === 'AUTOMATED'}
                  onChange={handleToggleAutomationMode}
                  disabled={toggleModeMutation.isPending}
                />
                <span className={styles.toggleSlider} />
              </label>
              <span className={styles.toggleText}>
                {activeChat.automationMode === 'AUTOMATED' ? '🤖 Bot respondiendo' : '👤 Control manual'}
              </span>
            </div>
          </div>

          <div className={styles.detailSection}>
            <span className={styles.detailLabel}>Etapa del Cliente</span>
            <select
              value={activeChat.leadStatus}
              onChange={handleLeadStatusChange}
              disabled={updateStatusMutation.isPending}
              className={styles.selectInput}
            >
              {Object.entries(LEAD_STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </aside>
      )}
    </div>
  );
}
