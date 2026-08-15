import { describe, it, expect, vi } from 'vitest'
import { createEventBus } from '../events/index.js'
import { createCorrelationId, now } from '../types/common.js'

describe('EventBus', () => {
  it('emits and receives events', () => {
    const bus = createEventBus()
    const handler = vi.fn()
    bus.on('system:ready', handler)
    bus.emit({
      type: 'system:ready',
      metadata: { timestamp: now(), correlationId: createCorrelationId() },
    })
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('unsubscribe stops delivery', () => {
    const bus = createEventBus()
    const handler = vi.fn()
    const unsub = bus.on('system:ready', handler)
    unsub()
    bus.emit({
      type: 'system:ready',
      metadata: { timestamp: now(), correlationId: createCorrelationId() },
    })
    expect(handler).not.toHaveBeenCalled()
  })

  it('once fires only once', () => {
    const bus = createEventBus()
    const handler = vi.fn()
    bus.once('system:ready', handler)
    const event = {
      type: 'system:ready' as const,
      metadata: { timestamp: now(), correlationId: createCorrelationId() },
    }
    bus.emit(event)
    bus.emit(event)
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('handler errors do not prevent other handlers', () => {
    const bus = createEventBus()
    const bad = vi.fn(() => { throw new Error('boom') })
    const good = vi.fn()
    bus.on('system:ready', bad)
    bus.on('system:ready', good)
    bus.emit({
      type: 'system:ready',
      metadata: { timestamp: now(), correlationId: createCorrelationId() },
    })
    expect(good).toHaveBeenCalled()
  })

  it('clear removes all listeners', () => {
    const bus = createEventBus()
    const handler = vi.fn()
    bus.on('system:ready', handler)
    bus.on('system:shutdown', handler)
    bus.clear()
    bus.emit({ type: 'system:ready', metadata: { timestamp: now(), correlationId: createCorrelationId() } })
    bus.emit({ type: 'system:shutdown', metadata: { timestamp: now(), correlationId: createCorrelationId() } })
    expect(handler).not.toHaveBeenCalled()
  })
})
