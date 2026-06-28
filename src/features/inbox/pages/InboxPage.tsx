import { useState, useEffect, useRef, type FormEvent } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { chatsApi } from '../../../api/chats';
import { Spinner } from '../../../components/ui/Spinner/Spinner';
import styles from './InboxPage.module.css';

export function InboxPage() {
  const queryClient = useQueryClient();
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [messageText, setMessageText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 1. Obtener listado de chats con polling de 3 segundos para "tiempo real"
  const { data: chats = [], isLoading: isLoadingChats } = useQuery({
    queryKey: ['chats'],
    queryFn: chatsApi.listChats,
    refetchInterval: 3000,
  });

  // 2. Obtener mensajes del chat activo con polling de 3 segundos
  const { data: messages = [], isLoading: isLoadingMessages } = useQuery({
    queryKey: ['messages', selectedCustomerId],
    queryFn: () => chatsApi.getChatMessages(selectedCustomerId!),
    enabled: !!selectedCustomerId,
    refetchInterval: 3000,
  });

  // 3. Mutación para enviar mensaje
  const sendMessageMutation = useMutation({
    mutationFn: (data: { customerId: string; content: string }) =>
      chatsApi.sendMessage(data.customerId, { content: data.content }),
    onSuccess: (newMsg) => {
      // Agregar el nuevo mensaje instantáneamente al caché de React Query
      queryClient.setQueryData<any[]>(['messages', selectedCustomerId], (old = []) => [
        ...old,
        newMsg,
      ]);
      queryClient.invalidateQueries({ queryKey: ['chats'] });
    },
  });

  // Auto-scroll al fondo al recibir o enviar mensajes
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Manejo de envío
  function handleSendMessage(e: FormEvent) {
    e.preventDefault();
    if (!messageText.trim() || !selectedCustomerId) return;

    sendMessageMutation.mutate({
      customerId: selectedCustomerId,
      content: messageText.trim(),
    });
    setMessageText('');
  }

  // Obtener chat seleccionado actualmente
  const activeChat = chats.find((c) => c.customerId === selectedCustomerId);

  // Formato de hora
  function formatTime(isoString: string) {
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  }

  // Obtener iniciales
  function getInitials(name: string) {
    return name
      .split(' ')
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  }

  return (
    <div className={styles.container}>
      {/* Sidebar de listado de chats */}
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
                onClick={() => setSelectedCustomerId(chat.customerId)}
                className={[
                  styles.chatItem,
                  selectedCustomerId === chat.customerId ? styles.chatItemActive : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <div className={styles.avatar}>{getInitials(chat.customerName)}</div>
                <div className={styles.chatInfo}>
                  <div className={styles.chatHeaderRow}>
                    <span className={styles.customerName}>{chat.customerName}</span>
                    <span className={styles.time}>{formatTime(chat.lastMessageAt)}</span>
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
            {/* Cabecera del chat */}
            <header className={styles.chatHeader}>
              <div className={styles.headerInfo}>
                <span className={styles.headerName}>{activeChat.customerName}</span>
                <span className={styles.headerStatus}>
                  <span className={styles.statusDot} /> Activo • {activeChat.platform}
                </span>
              </div>
            </header>

            {/* Historial de mensajes */}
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
                      <div
                        className={[
                          styles.bubble,
                          isOutbound ? styles.bubbleOutbound : styles.bubbleInbound,
                        ].join(' ')}
                      >
                        {msg.content}
                        <div className={styles.bubbleMeta}>
                          <span>{formatTime(msg.sentAt)}</span>
                          {isOutbound && (
                            <span className={styles.checkMark}>
                              {msg.status === 'READ' ? '✓✓' : '✓'}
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

            {/* Caja de texto para responder */}
            <div className={styles.inputContainer}>
              <form className={styles.inputForm} onSubmit={handleSendMessage}>
                <input
                  type="text"
                  placeholder="Escribe un mensaje..."
                  className={styles.textInput}
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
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
            </div>
          </>
        ) : (
          <div className={styles.emptyChatState}>
            <span className={styles.emptyIcon}>💬</span>
            <h2 className={styles.emptyTitle}>Selecciona un chat</h2>
            <p className={styles.emptyDesc}>
              Elige una conversación de la lista lateral para ver el historial y responder en tiempo real.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
