import type { BaseEvent } from './types.js'

export interface SystemReadyEvent extends BaseEvent<'system:ready'> {}
export interface SystemShutdownEvent extends BaseEvent<'system:shutdown'> {}
export interface SystemErrorEvent extends BaseEvent<'system:error'> {
  readonly error: string
  readonly component: string
  readonly fatal: boolean
}

export type SystemEvent =
  | SystemReadyEvent
  | SystemShutdownEvent
  | SystemErrorEvent
