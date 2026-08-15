import type { CancellationToken } from '../cancellation/token.js'

export interface EmotionResult {
  readonly emotion: string
  readonly confidence: number
}

export interface EmotionProvider {
  readonly name: string
  analyzeText(text: string, token: CancellationToken): Promise<EmotionResult>
  analyzeAudio(audio: Float32Array, token: CancellationToken): Promise<EmotionResult>
  dispose(): Promise<void>
}
