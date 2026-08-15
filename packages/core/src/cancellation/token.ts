/**
 * Cooperative cancellation token.
 * Long-running tasks check token.isCancelled periodically.
 * When cancelled, tasks should clean up and exit gracefully.
 */
export class CancellationToken {
  private _cancelled = false
  private _reason: string | undefined
  private readonly _callbacks: Array<(reason?: string) => void> = []

  get isCancelled(): boolean {
    return this._cancelled
  }

  get reason(): string | undefined {
    return this._reason
  }

  /**
   * Register a callback to be invoked when cancellation is requested.
   * If already cancelled, callback fires immediately.
   */
  onCancelled(callback: (reason?: string) => void): () => void {
    if (this._cancelled) {
      callback(this._reason)
      return () => {}
    }
    this._callbacks.push(callback)
    return () => {
      const idx = this._callbacks.indexOf(callback)
      if (idx >= 0) this._callbacks.splice(idx, 1)
    }
  }

  /**
   * Throws if the token has been cancelled.
   * Use at async checkpoints in long-running tasks.
   */
  throwIfCancelled(): void {
    if (this._cancelled) {
      throw new CancellationError(this._reason)
    }
  }

  /** @internal — Use CancellationSource to cancel */
  _cancel(reason?: string): void {
    if (this._cancelled) return
    this._cancelled = true
    this._reason = reason
    for (const cb of this._callbacks) {
      try {
        cb(reason)
      } catch (err) {
        console.warn('[CancellationToken] Callback error:', err)
      }
    }
    this._callbacks.length = 0
  }
}

/**
 * Creates and owns a CancellationToken.
 * The source can cancel the token; consumers only read the token.
 */
export class CancellationSource {
  readonly token: CancellationToken

  constructor() {
    this.token = new CancellationToken()
  }

  cancel(reason?: string): void {
    this.token._cancel(reason)
  }
}

/** Error thrown when a cancelled token's throwIfCancelled() is called */
export class CancellationError extends Error {
  readonly name = 'CancellationError'

  constructor(reason?: string) {
    super(reason ?? 'Operation was cancelled')
  }
}
