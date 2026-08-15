export * from './types.js'
export * from './audio.js'
export * from './speech.js'
export * from './conversation.js'
export * from './intelligence.js'
export * from './avatar.js'
export * from './system.js'

import { createLogger } from '../logging/logger.js'

import type { AudioEvent } from './audio.js'
import type { AvatarEvent } from './avatar.js'
import type { ConversationEvent } from './conversation.js'
import type { IntelligenceEvent } from './intelligence.js'
import type { SpeechEvent } from './speech.js'
import type { SystemEvent } from './system.js'
import type { BaseEvent, EventBus } from './types.js'

/** Union of all application events */
export type AppEvent =
  | AudioEvent
  | SpeechEvent
  | ConversationEvent
  | IntelligenceEvent
  | AvatarEvent
  | SystemEvent

const logger = createLogger('EventBus')

/** Internal handler type - erased at storage boundary */
type EventHandler = (event: BaseEvent) => void

/** Concrete EventBus implementation */
export function createEventBus(): EventBus {
  const listeners = new Map<string, Set<EventHandler>>()

  return {
    emit<E extends BaseEvent>(event: E): void {
      const handlers = listeners.get(event.type)
      if (handlers) {
        for (const handler of handlers) {
          try {
            handler(event)
          } catch (err) {
            logger.error(`Handler error for "${event.type}":`, { error: String(err) })
          }
        }
      }
    },

    on(type, handler) {
      if (!listeners.has(type)) {
        listeners.set(type, new Set())
      }
      // Type erasure at storage boundary — safe because emit dispatches by type key
      listeners.get(type)!.add(handler as EventHandler)
      return () => this.off(type, handler)
    },

    off(type, handler) {
      listeners.get(type)?.delete(handler as EventHandler)
    },

    once(type, handler) {
      const wrapper = ((event: BaseEvent) => {
        this.off(type, wrapper as typeof handler)
        handler(event as BaseEvent<typeof type>)
      }) as typeof handler
      return this.on(type, wrapper)
    },

    clear() {
      listeners.clear()
    },
  }
}

