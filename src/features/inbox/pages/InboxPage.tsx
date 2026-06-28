import { useState, useEffect, useRef, useCallback, type FormEvent } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { chatsApi } from '../../../api/chats';
import { useInboxSocket } from '../../../hooks/useInboxSocket';
import { Spinner } from '../../../components/ui/Spinner/Spinner';
import { getErrorMessage } from '../../../utils/errorMessage';
import styles from './InboxPage.module.css';

export function InboxPage() {
  const queryClient = useQueryClient();
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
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
                  <span className={styles.lastMessage}>{chat.customerPhone}</span>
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
    </div>
  );
}
