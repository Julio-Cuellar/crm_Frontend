import type { CustomerResponse, PipelineStage } from '../types/customer';

const CHANNEL_NAME = 'jchat.customer.pipeline';
const WINDOW_EVENT_NAME = 'jchat:customer-pipeline-realtime';

const sourceId =
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

interface BaseEvent {
  sourceId: string;
  sentAt: number;
}

export interface CustomerPipelineOptimisticEvent extends BaseEvent {
  type: 'customer.pipeline.optimistic';
  customerId: string;
  pipelineStage: PipelineStage;
  dealValue?: number | null;
}

export interface CustomerPipelineCommittedEvent extends BaseEvent {
  type: 'customer.pipeline.committed';
  customer: CustomerResponse;
}

export interface CustomerPipelineInvalidateEvent extends BaseEvent {
  type: 'customer.pipeline.invalidate';
  customerId: string;
}

export type CustomerPipelineRealtimeEvent =
  | CustomerPipelineOptimisticEvent
  | CustomerPipelineCommittedEvent
  | CustomerPipelineInvalidateEvent;

function dispatchWindowEvent(event: CustomerPipelineRealtimeEvent) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<CustomerPipelineRealtimeEvent>(WINDOW_EVENT_NAME, { detail: event }));
}

function createEvent<T extends Omit<CustomerPipelineRealtimeEvent, 'sourceId' | 'sentAt'>>(
  event: T
): T & BaseEvent {
  return {
    ...event,
    sourceId,
    sentAt: Date.now(),
  };
}

function postCustomerPipelineEvent(event: CustomerPipelineRealtimeEvent) {
  if (typeof BroadcastChannel === 'undefined') return;

  const channel = new BroadcastChannel(CHANNEL_NAME);
  channel.postMessage(event);
  channel.close();
}

export function broadcastCustomerPipelineOptimistic(data: {
  customerId: string;
  pipelineStage: PipelineStage;
  dealValue?: number | null;
}) {
  postCustomerPipelineEvent(
    createEvent({
      type: 'customer.pipeline.optimistic',
      ...data,
    })
  );
}

export function broadcastCustomerPipelineCommitted(customer: CustomerResponse) {
  postCustomerPipelineEvent(
    createEvent({
      type: 'customer.pipeline.committed',
      customer,
    })
  );
}

export function broadcastCustomerPipelineInvalidate(customerId: string) {
  postCustomerPipelineEvent(
    createEvent({
      type: 'customer.pipeline.invalidate',
      customerId,
    })
  );
}

export function subscribeCustomerPipelineEvents(
  onEvent: (event: CustomerPipelineRealtimeEvent) => void
) {
  if (typeof BroadcastChannel === 'undefined') return () => {};

  const channel = new BroadcastChannel(CHANNEL_NAME);

  const handleMessage = (message: MessageEvent<CustomerPipelineRealtimeEvent>) => {
    const event = message.data;
    if (!event || event.sourceId === sourceId) return;
    dispatchWindowEvent(event);
    onEvent(event);
  };

  channel.addEventListener('message', handleMessage);

  return () => {
    channel.removeEventListener('message', handleMessage);
    channel.close();
  };
}

export function subscribeCustomerPipelineWindowEvents(
  onEvent: (event: CustomerPipelineRealtimeEvent) => void
) {
  if (typeof window === 'undefined') return () => {};

  const handleEvent = (event: Event) => {
    onEvent((event as CustomEvent<CustomerPipelineRealtimeEvent>).detail);
  };

  window.addEventListener(WINDOW_EVENT_NAME, handleEvent);

  return () => {
    window.removeEventListener(WINDOW_EVENT_NAME, handleEvent);
  };
}
