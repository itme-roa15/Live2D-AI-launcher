import type { BaseEvent } from './types.js'

/** All valid orchestrator states */
export type OrchestratorState =
  | 'idle'
  | 'listening'
  | 'user_speaking'
  | 'processing'
  | 'thinking'
  | 'ai_speaking'
  | 'interrupted'
  | 'waiting'
  | 'error'

export interface StateTransitionEvent extends BaseEvent<'orchestrator:state:transition'> {
  readonly from: OrchestratorState
  readonly to: OrchestratorState
  readonly reason: string
}

export interface TurnStartedEvent extends BaseEvent<'orchestrator:turn:started'> {}
export interface TurnEndedEvent extends BaseEvent<'orchestrator:turn:ended'> {
  readonly durationMs: number
}

export interface BargeInEvent extends BaseEvent<'orchestrator:barge_in'> {
  /** The state we interrupted from */
  readonly interruptedState: OrchestratorState
}

export type ConversationEvent =
  | StateTransitionEvent
  | TurnStartedEvent
  | TurnEndedEvent
  | BargeInEvent
