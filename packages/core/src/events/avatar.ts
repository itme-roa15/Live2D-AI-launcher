import type { BaseEvent } from './types.js'

export interface AvatarExpressionChangedEvent extends BaseEvent<'avatar:expression:changed'> {
  readonly expression: string
  readonly intensity: number
}
export interface AvatarMouthValueEvent extends BaseEvent<'avatar:mouth:value'> {
  /** Mouth openness 0.0–1.0 for lip sync */
  readonly value: number
}
export interface AvatarLoadedEvent extends BaseEvent<'avatar:loaded'> {
  readonly modelId: string
}
export interface AvatarErrorEvent extends BaseEvent<'avatar:error'> {
  readonly error: string
}

export type AvatarEvent =
  | AvatarExpressionChangedEvent
  | AvatarMouthValueEvent
  | AvatarLoadedEvent
  | AvatarErrorEvent
