import type { BaseEvent } from './types.js'

export interface LlmTokenEvent extends BaseEvent<'llm:token'> {
  readonly token: string
  /** Accumulated text so far in this generation */
  readonly accumulated: string
}
export interface LlmGenerationCompleteEvent extends BaseEvent<'llm:generation:complete'> {
  readonly fullText: string
  readonly tokenCount: number
  readonly durationMs: number
}
export interface LlmGenerationCancelledEvent extends BaseEvent<'llm:generation:cancelled'> {}
export interface LlmErrorEvent extends BaseEvent<'llm:error'> {
  readonly error: string
}

export interface MemoryStoredEvent extends BaseEvent<'memory:stored'> {
  readonly memoryId: string
  readonly importance: number
}
export interface MemoryRetrievedEvent extends BaseEvent<'memory:retrieved'> {
  readonly results: ReadonlyArray<{
    readonly content: string
    readonly score: number
    readonly memoryId: string
  }>
}

export interface EmotionDetectedEvent extends BaseEvent<'emotion:detected'> {
  readonly emotion: string
  readonly confidence: number
  readonly source: 'transcript' | 'tone'
}

export interface EmotionUserDetectedEvent extends BaseEvent<'emotion:user:detected'> {
  readonly turn_id: string
  readonly speaker_id: string
  readonly emotion: string
  readonly confidence: number
  readonly intensity: number
}

export interface EmotionAiDetectedEvent extends BaseEvent<'emotion:ai:detected'> {
  readonly emotion: string
  readonly confidence?: number
}

export type IntelligenceEvent =
  | LlmTokenEvent
  | LlmGenerationCompleteEvent
  | LlmGenerationCancelledEvent
  | LlmErrorEvent
  | MemoryStoredEvent
  | MemoryRetrievedEvent
  | EmotionDetectedEvent
  | EmotionUserDetectedEvent
  | EmotionAiDetectedEvent
