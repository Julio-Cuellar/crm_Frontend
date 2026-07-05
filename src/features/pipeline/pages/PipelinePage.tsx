import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import { customersApi } from '../../../api/customers';
import { chatsApi } from '../../../api/chats';
import { useUpdateCustomerPipeline } from '../hooks/usePipelineMutations';
import { ROUTES } from '../../../router/routes';
import type { CustomerResponse, PipelineStage } from '../../../types/customer';
import type { ChatResponse } from '../../../types/chat';
import styles from './PipelinePage.module.css';

interface StageConfig {
  key: PipelineStage;
  label: string;
  color: string;
}

const STAGES: StageConfig[] = [
  { key: 'NEW', label: 'Nuevo', color: '#818cf8' },
  { key: 'CONTACTED', label: 'Contactado', color: '#38bdf8' },
  { key: 'PROPOSAL', label: 'Propuesta', color: '#fb923c' },
  { key: 'WON', label: 'Ganado', color: '#4ade80' },
  { key: 'LOST', label: 'Perdido', color: '#71717a' },
];

function formatRelativeTime(isoString: string | undefined): string {
  if (!isoString) return 'Sin actividad';
  const diffMs = Date.now() - new Date(isoString).getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Hace instantes';
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Hace ${diffHours} h`;
  const diffDays = Math.floor(diffHours / 24);
  return `Hace ${diffDays} ${diffDays === 1 ? 'día' : 'días'}`;
}

function formatMoney(value: number | null): string {
  if (!value) return '$0';
  return `$${value.toLocaleString()}`;
}

interface CardContentProps {
  customer: CustomerResponse;
  chat: ChatResponse | undefined;
  onEditValue?: (customer: CustomerResponse) => void;
  onOpenChat?: (customerId: string) => void;
}

function PipelineCardContent({ customer, chat, onEditValue, onOpenChat }: CardContentProps) {
  return (
    <>
      <div className={styles.cardHeader}>
        <span className={styles.cardName}>{customer.name || 'Sin nombre'}</span>
        {onEditValue && (
          <button
            type="button"
            className={styles.editValueButton}
            onClick={(e) => {
              e.stopPropagation();
              onEditValue(customer);
            }}
            title="Editar monto"
          >
            ✏️
          </button>
        )}
      </div>
      <span className={styles.cardPhone}>{customer.phone}</span>
      <span className={styles.cardValue}>{formatMoney(customer.dealValue)}</span>

      {chat && (
        <div className={styles.cardChatContext}>
          <p className={styles.cardMessagePreview}>{chat.lastMessagePreview || 'Sin mensajes aún'}</p>
          <div className={styles.cardChatMeta}>
            <span className={`${styles.modeBadge} ${chat.automationMode === 'AUTOMATED' ? styles.modeBot : styles.modeHuman}`}>
              {chat.automationMode === 'AUTOMATED' ? '🤖 Bot' : '👤 Manual'}
            </span>
            <span className={styles.cardTime}>{formatRelativeTime(chat.lastMessageAt)}</span>
          </div>
          {onOpenChat && (
            <button
              type="button"
              className={styles.openChatButton}
              onClick={(e) => {
                e.stopPropagation();
                onOpenChat(customer.id);
              }}
            >
              Ver conversación →
            </button>
          )}
        </div>
      )}
    </>
  );
}

interface CardProps {
  customer: CustomerResponse;
  chat: ChatResponse | undefined;
  onEditValue: (customer: CustomerResponse) => void;
  onOpenChat: (customerId: string) => void;
}

function PipelineCard({ customer, chat, onEditValue, onOpenChat }: CardProps) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: customer.id,
  });

  return (
    <div
      ref={setNodeRef}
      className={[styles.card, isDragging ? styles.cardGhost : ''].filter(Boolean).join(' ')}
      {...attributes}
      {...listeners}
    >
      <PipelineCardContent customer={customer} chat={chat} onEditValue={onEditValue} onOpenChat={onOpenChat} />
    </div>
  );
}

interface ColumnProps {
  stage: StageConfig;
  customers: CustomerResponse[];
  chatsByCustomerId: Map<string, ChatResponse>;
  onEditValue: (customer: CustomerResponse) => void;
  onOpenChat: (customerId: string) => void;
}

function PipelineColumn({ stage, customers, chatsByCustomerId, onEditValue, onOpenChat }: ColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: stage.key });
  const totalValue = customers.reduce((sum, c) => sum + (c.dealValue || 0), 0);

  return (
    <div
      ref={setNodeRef}
      className={[styles.column, isOver ? styles.columnOver : ''].filter(Boolean).join(' ')}
    >
      <div className={styles.columnHeader}>
        <div className={styles.columnHeaderTop}>
          <span className={styles.columnDot} style={{ backgroundColor: stage.color }} />
          <span className={styles.columnLabel}>{stage.label}</span>
          <span className={styles.columnCount}>{customers.length}</span>
        </div>
        <span className={styles.columnValue}>{formatMoney(totalValue)}</span>
      </div>

      <div className={styles.columnBody}>
        {customers.length === 0 ? (
          <div className={styles.columnEmpty}>Sin leads</div>
        ) : (
          customers.map((customer) => (
            <PipelineCard
              key={customer.id}
              customer={customer}
              chat={chatsByCustomerId.get(customer.id)}
              onEditValue={onEditValue}
              onOpenChat={onOpenChat}
            />
          ))
        )}
      </div>
    </div>
  );
}

export function PipelinePage() {
  const navigate = useNavigate();
  const updatePipeline = useUpdateCustomerPipeline();
  const [editingCustomer, setEditingCustomer] = useState<CustomerResponse | null>(null);
  const [dealValueInput, setDealValueInput] = useState('');
  const [activeCustomer, setActiveCustomer] = useState<CustomerResponse | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const { data: customers = [], isLoading } = useQuery({
    queryKey: ['customers'],
    queryFn: customersApi.list,
  });

  const { data: chats = [] } = useQuery({
    queryKey: ['chats'],
    queryFn: chatsApi.listChats,
  });

  const chatsByCustomerId = useMemo(() => {
    const map = new Map<string, ChatResponse>();
    chats.forEach((chat) => map.set(chat.customerId, chat));
    return map;
  }, [chats]);

  const customersByStage = useMemo(() => {
    const grouped: Record<PipelineStage, CustomerResponse[]> = {
      NEW: [],
      CONTACTED: [],
      PROPOSAL: [],
      WON: [],
      LOST: [],
    };
    customers.forEach((c) => {
      const stage = grouped[c.pipelineStage] ? c.pipelineStage : 'NEW';
      grouped[stage].push(c);
    });
    return grouped;
  }, [customers]);

  function handleDragStart(event: DragStartEvent) {
    const customer = customers.find((c) => c.id === event.active.id);
    setActiveCustomer(customer ?? null);
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveCustomer(null);
    const { active, over } = event;
    if (!over) return;

    const customerId = active.id as string;
    const newStage = over.id as PipelineStage;
    const customer = customers.find((c) => c.id === customerId);
    if (!customer || customer.pipelineStage === newStage) return;

    updatePipeline.mutate({ customerId, pipelineStage: newStage, dealValue: customer.dealValue });
  }

  function openEditValue(customer: CustomerResponse) {
    setEditingCustomer(customer);
    setDealValueInput(customer.dealValue ? String(customer.dealValue) : '');
  }

  function handleSaveValue(e: React.FormEvent) {
    e.preventDefault();
    if (!editingCustomer) return;
    const parsed = dealValueInput.trim() ? Number(dealValueInput) : null;
    updatePipeline.mutate({
      customerId: editingCustomer.id,
      pipelineStage: editingCustomer.pipelineStage,
      dealValue: parsed,
    });
    setEditingCustomer(null);
  }

  function handleOpenChat(customerId: string) {
    navigate(`${ROUTES.INBOX}?customerId=${customerId}`);
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>Pipeline</h1>
      </header>

      {isLoading ? (
        <div className={styles.loadingState}>Cargando pipeline...</div>
      ) : (
        <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
          <div className={styles.board}>
            {STAGES.map((stage) => (
              <PipelineColumn
                key={stage.key}
                stage={stage}
                customers={customersByStage[stage.key]}
                chatsByCustomerId={chatsByCustomerId}
                onEditValue={openEditValue}
                onOpenChat={handleOpenChat}
              />
            ))}
          </div>

          <DragOverlay>
            {activeCustomer && (
              <div className={`${styles.card} ${styles.cardOverlay}`}>
                <PipelineCardContent
                  customer={activeCustomer}
                  chat={chatsByCustomerId.get(activeCustomer.id)}
                />
              </div>
            )}
          </DragOverlay>
        </DndContext>
      )}

      {editingCustomer && (
        <div className={styles.modalOverlay} onClick={() => setEditingCustomer(null)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <h2 className={styles.modalTitle}>Monto del trato</h2>
            <p className={styles.modalSubtitle}>{editingCustomer.name || editingCustomer.phone}</p>
            <form onSubmit={handleSaveValue}>
              <input
                type="number"
                min="0"
                step="0.01"
                className={styles.modalInput}
                value={dealValueInput}
                onChange={(e) => setDealValueInput(e.target.value)}
                placeholder="0"
                autoFocus
              />
              <div className={styles.modalActions}>
                <button type="button" className={styles.cancelButton} onClick={() => setEditingCustomer(null)}>
                  Cancelar
                </button>
                <button type="submit" className={styles.submitButton}>
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
