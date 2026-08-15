import type { CancellationToken } from '../cancellation/token.js'

export interface EmbeddingProvider {
  readonly name: string
  embed(text: string, token: CancellationToken): Promise<number[]>
  dispose(): Promise<void>
}
