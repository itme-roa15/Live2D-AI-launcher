import { describe, it, expect, vi } from 'vitest'
import { CancellationSource, CancellationError } from '../cancellation/token.js'

describe('CancellationToken', () => {
  it('starts uncancelled', () => {
    const source = new CancellationSource()
    expect(source.token.isCancelled).toBe(false)
  })

  it('becomes cancelled after cancel()', () => {
    const source = new CancellationSource()
    source.cancel('test reason')
    expect(source.token.isCancelled).toBe(true)
    expect(source.token.reason).toBe('test reason')
  })

  it('throwIfCancelled throws CancellationError', () => {
    const source = new CancellationSource()
    source.cancel()
    expect(() => source.token.throwIfCancelled()).toThrow(CancellationError)
  })

  it('fires onCancelled callbacks', () => {
    const source = new CancellationSource()
    const cb = vi.fn()
    source.token.onCancelled(cb)
    source.cancel('barge-in')
    expect(cb).toHaveBeenCalledWith('barge-in')
  })

  it('fires onCancelled immediately if already cancelled', () => {
    const source = new CancellationSource()
    source.cancel('already')
    const cb = vi.fn()
    source.token.onCancelled(cb)
    expect(cb).toHaveBeenCalledWith('already')
  })

  it('unsubscribe prevents callback', () => {
    const source = new CancellationSource()
    const cb = vi.fn()
    const unsub = source.token.onCancelled(cb)
    unsub()
    source.cancel()
    expect(cb).not.toHaveBeenCalled()
  })

  it('cancelling twice is idempotent', () => {
    const source = new CancellationSource()
    const cb = vi.fn()
    source.token.onCancelled(cb)
    source.cancel('first')
    source.cancel('second')
    expect(cb).toHaveBeenCalledTimes(1)
    expect(source.token.reason).toBe('first')
  })
})
