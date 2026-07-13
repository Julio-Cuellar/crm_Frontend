import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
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
import { subscribeCustomerPipelineWindowEvents } from '../../../utils/customerPipelineRealtime';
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

const DROP_ANIMATION_MS = 220;
const CARD_FLIGHT_ANIMATION_MS = 520;

const dropAnimation = {
  duration: DROP_ANIMATION_MS,
  easing: 'cubic-bezier(0.2, 0, 0, 1)',
};

interface RectSnapshot {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface CardFlight {
  id: string;
  customer: CustomerResponse;
  from: RectSnapshot;
  to: RectSnapshot;
  key: number;
}

interface PendingCardFlight {
  customer: CustomerResponse;
  from: RectSnapshot;
  toStage: PipelineStage;
}

function snapshotRect(rect: DOMRect): RectSnapshot {
  return {
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
  };
}

function rectMoved(from: RectSnapshot, to: RectSnapshot): boolean {
  return Math.abs(from.left - to.left) > 4 || Math.abs(from.top - to.top) > 4;
}

function getFlightStyle(flight: CardFlight): CSSProperties {
  return {
    '--flight-from-x': `${flight.from.left}px`,
    '--flight-from-y': `${flight.from.top}px`,
    '--flight-to-x': `${flight.to.left}px`,
    '--flight-to-y': `${flight.to.top}px`,
    '--flight-width': `${flight.from.width}px`,
  } as CSSProperties;
}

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
  activeCustomerId: string | null;
  isFlying: boolean;
  setCardNode: (customerId: string, node: HTMLDivElement | null) => void;
}

function PipelineCard({
  customer,
  chat,
  onEditValue,
  onOpenChat,
  activeCustomerId,
  isFlying,
  setCardNode,
}: CardProps) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: customer.id,
  });
  // Cada card es también droppable para detectar el índice destino al reordenar
  // dentro de (o hacia) una columna. El prefijo 'card:' lo distingue del id de columna.
  const { setNodeRef: setDroppableRef } = useDroppable({ id: `card:${customer.id}` });
  const isActiveCard = isDragging || customer.id === activeCustomerId || isFlying;
  const setCombinedRef = useCallback(
    (node: HTMLDivElement | null) => {
      setNodeRef(node);
      setDroppableRef(node);
      setCardNode(customer.id, node);
    },
    [customer.id, setCardNode, setNodeRef, setDroppableRef]
  );

  return (
    <div
      ref={setCombinedRef}
      className={[styles.card, isActiveCard ? styles.cardGhost : ''].filter(Boolean).join(' ')}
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
  activeCustomerId: string | null;
  flyingCustomerIds: Set<string>;
  setCardNode: (customerId: string, node: HTMLDivElement | null) => void;
}

function PipelineColumn({
  stage,
  customers,
  chatsByCustomerId,
  onEditValue,
  onOpenChat,
  activeCustomerId,
  flyingCustomerIds,
  setCardNode,
}: ColumnProps) {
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
              activeCustomerId={activeCustomerId}
              isFlying={flyingCustomerIds.has(customer.id)}
              setCardNode={setCardNode}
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
  const [stageOverrides, setStageOverrides] = useState<Partial<Record<string, PipelineStage>>>({});
  const [cardFlights, setCardFlights] = useState<Record<string, CardFlight>>({});
  const [preparingFlightIds, setPreparingFlightIds] = useState<Set<string>>(() => new Set());
  const dropCleanupTimerRef = useRef<number | null>(null);
  const cardNodesRef = useRef(new Map<string, HTMLDivElement>());
  const customersByIdRef = useRef(new Map<string, CustomerResponse>());
  const previousLayoutRef = useRef(new Map<string, { stage: PipelineStage; rect: RectSnapshot }>());
  const pendingCardFlightsRef = useRef(new Map<string, PendingCardFlight>());
  const flightTimersRef = useRef(new Map<string, number>());
  const suppressFlightIdsRef = useRef(new Set<string>());

  const flyingCustomerIds = useMemo(() => {
    const ids = new Set(Object.keys(cardFlights));
    preparingFlightIds.forEach((id) => ids.add(id));
    return ids;
  }, [cardFlights, preparingFlightIds]);

  const setCardNode = useCallback((customerId: string, node: HTMLDivElement | null) => {
    if (node) {
      cardNodesRef.current.set(customerId, node);
      return;
    }
    cardNodesRef.current.delete(customerId);
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const { data: customers = [], isLoading } = useQuery({
    queryKey: ['customers'],
    queryFn: customersApi.list,
  });

  useEffect(() => {
    customersByIdRef.current = new Map(customers.map((customer) => [customer.id, customer]));
  }, [customers]);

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
      const pipelineStage = stageOverrides[c.id] ?? c.pipelineStage;
      const stage = grouped[pipelineStage] ? pipelineStage : 'NEW';
      grouped[stage].push(c);
    });
    // Orden dentro de cada columna por `position` (empates → createdAt para estabilidad).
    (Object.keys(grouped) as PipelineStage[]).forEach((stage) => {
      grouped[stage].sort(
        (a, b) => a.position - b.position || a.createdAt.localeCompare(b.createdAt)
      );
    });
    return grouped;
  }, [customers, stageOverrides]);

  useLayoutEffect(() => {
    const nextLayout = new Map<string, { stage: PipelineStage; rect: RectSnapshot }>();
    const flights: CardFlight[] = [];

    customers.forEach((customer) => {
      const stage = stageOverrides[customer.id] ?? customer.pipelineStage;
      const node = cardNodesRef.current.get(customer.id);
      if (!node) return;

      const rect = snapshotRect(node.getBoundingClientRect());
      const previous = previousLayoutRef.current.get(customer.id);

      if (previous && previous.stage !== stage) {
        const shouldSuppress = suppressFlightIdsRef.current.has(customer.id) || activeCustomer?.id === customer.id;
        const pendingFlight = pendingCardFlightsRef.current.get(customer.id);
        const fromRect = pendingFlight?.toStage === stage ? pendingFlight.from : previous.rect;
        const flightCustomer = pendingFlight?.toStage === stage ? pendingFlight.customer : customer;

        if (!shouldSuppress && rectMoved(fromRect, rect)) {
          flights.push({
            id: customer.id,
            customer: flightCustomer,
            from: fromRect,
            to: rect,
            key: Date.now() + flights.length,
          });
        }
        pendingCardFlightsRef.current.delete(customer.id);
        clearPreparingFlight(customer.id);
      }

      nextLayout.set(customer.id, { stage, rect });
    });

    previousLayoutRef.current = nextLayout;
    flights.forEach(startCardFlight);
  }, [activeCustomer, customers, stageOverrides]);

  useEffect(() => {
    return () => {
      if (dropCleanupTimerRef.current !== null) {
        window.clearTimeout(dropCleanupTimerRef.current);
      }
      flightTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
      flightTimersRef.current.clear();
    };
  }, []);

  useEffect(() => {
    return subscribeCustomerPipelineWindowEvents((event) => {
      if (event.type !== 'customer.pipeline.optimistic') return;

      const customer = customersByIdRef.current.get(event.customerId);
      const node = cardNodesRef.current.get(event.customerId);
      if (!customer || !node || customer.pipelineStage === event.pipelineStage) return;

      pendingCardFlightsRef.current.set(event.customerId, {
        customer: {
          ...customer,
          pipelineStage: event.pipelineStage,
          dealValue: event.dealValue !== undefined ? event.dealValue : customer.dealValue,
        },
        from: snapshotRect(node.getBoundingClientRect()),
        toStage: event.pipelineStage,
      });
      markPreparingFlight(event.customerId);
    });
  }, []);

  function clearDropCleanupTimer() {
    if (dropCleanupTimerRef.current !== null) {
      window.clearTimeout(dropCleanupTimerRef.current);
      dropCleanupTimerRef.current = null;
    }
  }

  function clearFlightTimer(customerId: string) {
    const timerId = flightTimersRef.current.get(customerId);
    if (timerId !== undefined) {
      window.clearTimeout(timerId);
      flightTimersRef.current.delete(customerId);
    }
  }

  function clearPreparingFlight(customerId: string) {
    setPreparingFlightIds((current) => {
      if (!current.has(customerId)) return current;
      const next = new Set(current);
      next.delete(customerId);
      return next;
    });
  }

  function markPreparingFlight(customerId: string) {
    setPreparingFlightIds((current) => {
      if (current.has(customerId)) return current;
      const next = new Set(current);
      next.add(customerId);
      return next;
    });
  }

  function startCardFlight(flight: CardFlight) {
    clearFlightTimer(flight.id);
    setCardFlights((current) => ({
      ...current,
      [flight.id]: flight,
    }));

    const timerId = window.setTimeout(() => {
      setCardFlights((current) => {
        const next = { ...current };
        delete next[flight.id];
        return next;
      });
      flightTimersRef.current.delete(flight.id);
    }, CARD_FLIGHT_ANIMATION_MS);

    flightTimersRef.current.set(flight.id, timerId);
  }

  function finishDragAfterDropAnimation() {
    clearDropCleanupTimer();
    dropCleanupTimerRef.current = window.setTimeout(() => {
      setActiveCustomer(null);
      dropCleanupTimerRef.current = null;
    }, DROP_ANIMATION_MS);
  }

  function clearStageOverride(customerId: string) {
    setStageOverrides((current) => {
      if (!current[customerId]) return current;
      const next = { ...current };
      delete next[customerId];
      return next;
    });
  }

  function handleDragStart(event: DragStartEvent) {
    clearDropCleanupTimer();
    const customer = customers.find((c) => c.id === event.active.id);
    setActiveCustomer(customer ?? null);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over) {
      finishDragAfterDropAnimation();
      return;
    }

    const customerId = active.id as string;
    const customer = customers.find((c) => c.id === customerId);
    if (!customer) {
      finishDragAfterDropAnimation();
      return;
    }

    // El destino puede ser una columna (id = stage) o una tarjeta (id = 'card:<id>').
    // Soltar sobre una tarjeta permite insertar en una posición concreta de la columna.
    const overId = over.id as string;
    let targetStage: PipelineStage;
    let overCardId: string | null = null;
    if (overId.startsWith('card:')) {
      overCardId = overId.slice('card:'.length);
      if (overCardId === customerId) {
        finishDragAfterDropAnimation();
        return;
      }
      const overCustomer = customers.find((c) => c.id === overCardId);
      if (!overCustomer) {
        finishDragAfterDropAnimation();
        return;
      }
      targetStage = (stageOverrides[overCardId] ?? overCustomer.pipelineStage) as PipelineStage;
    } else {
      targetStage = overId as PipelineStage;
    }

    if (!customersByStage[targetStage]) {
      finishDragAfterDropAnimation();
      return;
    }

    // Índice destino dentro de la columna: la posición de la tarjeta sobre la que se
    // soltó (excluyendo la arrastrada); si se soltó en el fondo de la columna, al final.
    const ordered = customersByStage[targetStage].filter((c) => c.id !== customerId);
    let targetPosition: number;
    if (overCardId) {
      const idx = ordered.findIndex((c) => c.id === overCardId);
      targetPosition = idx === -1 ? ordered.length : idx;
    } else {
      targetPosition = ordered.length;
    }

    const stageChanged = customer.pipelineStage !== targetStage;
    if (stageChanged) {
      suppressFlightIdsRef.current.add(customerId);
      flushSync(() => {
        setStageOverrides((current) => ({ ...current, [customerId]: targetStage }));
      });
    }

    finishDragAfterDropAnimation();
    updatePipeline.mutate(
      {
        customerId,
        pipelineStage: targetStage,
        dealValue: customer.dealValue,
        position: targetPosition,
      },
      {
        onSettled: () => {
          suppressFlightIdsRef.current.delete(customerId);
          clearStageOverride(customerId);
        },
      }
    );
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
        <DndContext
          sensors={sensors}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={finishDragAfterDropAnimation}
        >
          <div className={styles.board}>
            {STAGES.map((stage) => (
              <PipelineColumn
                key={stage.key}
                stage={stage}
                customers={customersByStage[stage.key]}
                chatsByCustomerId={chatsByCustomerId}
                onEditValue={openEditValue}
                onOpenChat={handleOpenChat}
                activeCustomerId={activeCustomer?.id ?? null}
                flyingCustomerIds={flyingCustomerIds}
                setCardNode={setCardNode}
              />
            ))}
          </div>

          <div className={styles.travelLayer} aria-hidden="true">
            {Object.values(cardFlights).map((flight) => (
              <div
                key={flight.key}
                className={`${styles.card} ${styles.travelCard}`}
                style={getFlightStyle(flight)}
              >
                <PipelineCardContent
                  customer={flight.customer}
                  chat={chatsByCustomerId.get(flight.customer.id)}
                />
              </div>
            ))}
          </div>

          <DragOverlay dropAnimation={dropAnimation}>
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
