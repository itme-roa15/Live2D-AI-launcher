import type { CancellationToken } from '../cancellation/token.js'

export interface MemoryRecord {
  readonly id: string
  readonly content: string
  readonly timestamp: number
  readonly importance: number
  readonly metadata: Record<string, unknown>
}

export interface VectorStore {
  readonly name: string
  store(memory: MemoryRecord, vector: number[]): Promise<void>
  search(vector: number[], limit: number, token: CancellationToken): Promise<Array<MemoryRecord & { score: number }>>
  dispose(): Promise<void>
}
