/** Branded type helper for nominal typing */
export type Brand<T, B extends string> = T & { readonly __brand: B }

/** Unique identifier for a conversation turn */
export type TurnId = Brand<string, 'TurnId'>

/** Unique identifier for a recognized speaker */
export type SpeakerId = Brand<string, 'SpeakerId'>

/** Unique identifier for a correlation chain (tracing events across pipeline) */
export type CorrelationId = Brand<string, 'CorrelationId'>

/** Timestamp in milliseconds since epoch */
export type Timestamp = Brand<number, 'Timestamp'>

export function createTurnId(): TurnId {
  return crypto.randomUUID() as TurnId
}

export function createCorrelationId(): CorrelationId {
  return crypto.randomUUID() as CorrelationId
}

export function now(): Timestamp {
  return Date.now() as Timestamp
}
