import type { BaseEvent, EventBus } from '@ai-companion/core'

/** Collects all events of a given type for assertions */
export function collectEvents<T extends string>(
  bus: EventBus,
  type: T,
): { events: BaseEvent[]; dispose: () => void } {
  const events: BaseEvent[] = []
  const dispose = bus.on(type, (event) => {
    events.push(event)
  })
  return { events, dispose }
}

export function waitForEvent<T extends string>(
  bus: EventBus,
  type: T,
  timeoutMs = 5000,
): Promise<BaseEvent<T>> {
  return new Promise((resolve, reject) => {
    const dispose = bus.on(type, (event) => {
      clearTimeout(timer)
      dispose()
      resolve(event)
    })
    const timer = setTimeout(() => {
      dispose()
      reject(new Error(`Timeout waiting for event "${type}"`))
    }, timeoutMs)
  })
}
