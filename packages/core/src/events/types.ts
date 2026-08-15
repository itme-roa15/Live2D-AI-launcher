import type { CorrelationId, Timestamp, TurnId } from '../types/common.js'

/** Base metadata attached to every event */
export interface EventMetadata {
  /** When the event was emitted */
  readonly timestamp: Timestamp
  /** Correlation chain for tracing */
  readonly correlationId: CorrelationId
  /** The turn this event belongs to (if applicable) */
  readonly turnId?: TurnId
}

/** Base event interface — all events extend this */
export interface BaseEvent<T extends string = string> {
  readonly type: T
  readonly metadata: EventMetadata
}

/** Type-safe event emitter interface */
export interface EventBus {
  emit<E extends BaseEvent>(event: E): void
  on<T extends string>(
    type: T,
    handler: (event: BaseEvent<T>) => void
  ): () => void
  off<T extends string>(
    type: T,
    handler: (event: BaseEvent<T>) => void
  ): void
  once<T extends string>(
    type: T,
    handler: (event: BaseEvent<T>) => void
  ): () => void
  /** Remove all listeners */
  clear(): void
}
